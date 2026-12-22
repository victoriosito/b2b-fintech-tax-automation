import { XMLParser } from "fast-xml-parser";
import { GoogleGenAI, Type } from "@google/genai";
import { calcularImpuestosBolivianos, round2 } from "@/lib/accounting-engine";
import { ResultadoExtraccionIA, TipoDocumento } from "@/types/finanzas";

/**
 * CAPA 1 DETERMINÍSTICA (COSTO USD 0):
 * Lee directamente cualquier archivo XML oficial de Facturación Electrónica o
 * Computarizada en Línea del SIAT Bolivia (Compra-Venta, Servicios Básicos, Hidrocarburos).
 */
export function parseSiatXmlBolivia(
  xmlContent: string,
  nitEmpresaEsperado: string
): ResultadoExtraccionIA {
  const parser = new XMLParser({
    ignoreAttributes: false,
    removeNSPrefix: true, // Elimina prefijos xsi / ns2 de esquemas XSD del SIN
    parseTagValue: true,
  });

  const parsed = parser.parse(xmlContent);
  const raiz =
    parsed.facturaElectronicaCompraVenta ||
    parsed.facturaComputarizadaCompraVenta ||
    parsed.facturaElectronicaServicioBasico ||
    parsed.facturaComputarizadaServicioBasico ||
    parsed.facturaElectronicaComercializacionHidrocarburo ||
    parsed.facturaComputarizadaComercializacionHidrocarburo ||
    Object.values(parsed).find(
      (v): v is Record<string, unknown> =>
        typeof v === "object" && v !== null && "cabecera" in v
    );

  if (!raiz || typeof raiz !== "object" || !("cabecera" in raiz)) {
    throw new Error("El archivo XML no contiene una cabecera válida del SIAT Bolivia.");
  }

  const cab = (raiz as { cabecera: Record<string, unknown> }).cabecera;
  const nitEmisor = String(cab.nitEmisor ?? "");
  const razonSocialEmisor = String(cab.razonSocialEmisor ?? "Proveedor SIAT");
  const nroFactura = String(cab.numeroFactura ?? "0");
  const cuf = String(cab.cuf ?? "");
  const nitCompradorDetectado = String(cab.numeroDocumento ?? "");
  const fechaRaw = String(cab.fechaEmision ?? new Date().toISOString());
  const fechaEmision = fechaRaw.slice(0, 10);

  const montoTotal = Number(cab.montoTotal ?? 0);
  const montoSujetoIva = Number(cab.montoTotalSujetoIva ?? montoTotal);
  const descuentos = Number(cab.descuentoAdicional ?? 0);

  // Detectar si es hidrocarburos (70%) o servicios básicos con tasas municipales
  const esCombustible =
    "facturaElectronicaComercializacionHidrocarburo" in parsed ||
    "facturaComputarizadaComercializacionHidrocarburo" in parsed ||
    /surtidor|estacion de servicio|ypfb|combustible/i.test(razonSocialEmisor);

  const tieneTasasNoIva =
    !esCombustible && round2(montoTotal - descuentos - montoSujetoIva) > 0.5;

  const tipoDocumento: TipoDocumento = esCombustible
    ? "FACTURA_COMBUSTIBLE_70"
    : tieneTasasNoIva
    ? "SERVICIO_BASICO_TASAS"
    : "FACTURA_SIAT";

  const importeNoSujeto = round2(Math.max(0, montoTotal - descuentos - montoSujetoIva));
  const calculo = calcularImpuestosBolivianos({
    tipoDocumento,
    importeTotalBs: montoTotal,
    importeNoSujetoCfBs: importeNoSujeto,
    descuentosBs: descuentos,
  });

  const alertaNit =
    nitCompradorDetectado &&
    nitEmpresaEsperado &&
    nitCompradorDetectado !== nitEmpresaEsperado
      ? `NIT en factura (${nitCompradorDetectado}) NO coincide con el NIT de la empresa (${nitEmpresaEsperado}). Sin derecho a Crédito Fiscal IVA.`
      : undefined;

  const cuentaPucSugerida = esCombustible
    ? "5.2.01.002"
    : tieneTasasNoIva
    ? "5.2.01.001"
    : "5.2.01.004";

  return {
    metodoExtraccion: "XML_SIAT_GRATIS",
    tipoDocumento,
    flujo: "COMPRA",
    fechaEmision,
    nitEmisor,
    razonSocialEmisor,
    nitCompradorDetectado,
    nroFactura,
    cuf,
    importeTotalBs: calculo.importeTotalBs,
    importeNoSujetoCfBs: calculo.importeNoSujetoCfBs,
    descuentosBs: calculo.descuentosBs,
    importeBaseCfBs: calculo.importeBaseCfBs,
    ivaCalculadoBs: calculo.ivaCalculadoBs,
    cuentaPucSugerida,
    centroCostoSugerido: esCombustible ? "CC-LOG" : "CC-ADM",
    glosaSugerida: `Compra según Factura SIAT #${nroFactura} - ${razonSocialEmisor}`,
    alertaAuditoria: alertaNit,
  };
}

/**
 * Decodifica una URL de código QR oficial del SIN:
 * https://siat.impuestos.gob.bo/consulta/QR?nit=...&cuf=...&numero=...&t=2
 */
export function parseSiatQrUrl(qrUrl: string) {
  try {
    const url = new URL(qrUrl.trim());
    return {
      nitEmisor: url.searchParams.get("nit") ?? "",
      cuf: url.searchParams.get("cuf") ?? "",
      nroFactura: url.searchParams.get("numero") ?? "",
    };
  } catch {
    return null;
  }
}

/**
 * CAPA 2 MULTIMODAL IA (GEMINI 2.5 FLASH):
 * Procesa fotos de rollos térmicos, PDFs de facturas y recibos sin factura.
 */
export async function extractDocumentWithGemini(params: {
  base64Data: string;
  mimeType: string;
  nitEmpresaEsperado: string;
}): Promise<ResultadoExtraccionIA> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === "tu_api_key_de_google_ai_studio") {
    throw new Error("GEMINI_API_KEY_MISSING");
  }

  const ai = new GoogleGenAI({ apiKey });

  const response = await ai.models.generateContent({
    model: "gemini-2.5-flash",
    contents: [
      {
        inlineData: {
          data: params.base64Data,
          mimeType: params.mimeType,
        },
      },
      {
        text: `Eres un auditor contable experto en tributación boliviana (SIN / SIAT).
Extrae los datos exactos de este documento boliviano (puede ser Factura SIAT, factura de gasolina Ley 317 70%, factura de servicio básico CRE/DELAPAZ/ELFEC con tasas de aseo/alumbrado, o un recibo manual sin factura).
Presta especial atención a la línea "IMPORTE BASE CRÉDITO FISCAL" impresa en las facturas bolivianas.
Cuentas PUC disponibles:
- 5.1.01.001 (Compra mercadería/insumos)
- 5.2.01.001 (Servicios básicos luz/agua/internet)
- 5.2.01.002 (Combustibles y lubricantes)
- 5.2.01.003 (Transporte, viáticos, refrigerios)
- 5.2.01.004 (Mantenimiento, ferretería, papelería)
- 5.2.01.005 (Honorarios profesionales)
- 5.2.02.001 (Gasto sin factura no deducible)`,
      },
    ],
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          tipoDocumento: {
            type: Type.STRING,
            enum: [
              "FACTURA_SIAT",
              "FACTURA_COMBUSTIBLE_70",
              "SERVICIO_BASICO_TASAS",
              "RECIBO_SIN_FACTURA",
            ],
          },
          fechaEmision: { type: Type.STRING, description: "Formato YYYY-MM-DD" },
          nitEmisor: { type: Type.STRING },
          razonSocialEmisor: { type: Type.STRING },
          nitCompradorDetectado: { type: Type.STRING },
          nroFactura: { type: Type.STRING },
          cuf: { type: Type.STRING },
          importeTotalBs: { type: Type.NUMBER },
          importeBaseCfImpresoBs: { type: Type.NUMBER },
          descuentosBs: { type: Type.NUMBER },
          cuentaPucSugerida: { type: Type.STRING },
          centroCostoSugerido: { type: Type.STRING },
          glosaSugerida: { type: Type.STRING },
        },
        required: [
          "tipoDocumento",
          "fechaEmision",
          "razonSocialEmisor",
          "importeTotalBs",
          "cuentaPucSugerida",
          "glosaSugerida",
        ],
      },
    },
  });

  const raw = JSON.parse(response.text || "{}");
  const total = Number(raw.importeTotalBs ?? 0);
  const descuentos = Number(raw.descuentosBs ?? 0);
  const baseImpresa = Number(raw.importeBaseCfImpresoBs ?? total - descuentos);
  const noSujeto = round2(Math.max(0, total - descuentos - baseImpresa));

  const calculo = calcularImpuestosBolivianos({
    tipoDocumento: raw.tipoDocumento as TipoDocumento,
    importeTotalBs: total,
    importeNoSujetoCfBs: noSujeto,
    descuentosBs: descuentos,
  });

  const nitComp = String(raw.nitCompradorDetectado ?? "");
  const alertaAuditoria =
    raw.tipoDocumento !== "RECIBO_SIN_FACTURA" &&
    nitComp &&
    params.nitEmpresaEsperado &&
    nitComp !== params.nitEmpresaEsperado
      ? `NIT comprador detectado (${nitComp}) difiere del NIT de la empresa (${params.nitEmpresaEsperado}).`
      : undefined;

  return {
    metodoExtraccion: "GEMINI_FLASH_VISION",
    tipoDocumento: raw.tipoDocumento,
    flujo: "COMPRA",
    fechaEmision: raw.fechaEmision || new Date().toISOString().slice(0, 10),
    nitEmisor: String(raw.nitEmisor || "0"),
    razonSocialEmisor: String(raw.razonSocialEmisor || "Proveedor"),
    nitCompradorDetectado: nitComp,
    nroFactura: String(raw.nroFactura || "S/N"),
    cuf: String(raw.cuf || ""),
    importeTotalBs: calculo.importeTotalBs,
    importeNoSujetoCfBs: calculo.importeNoSujetoCfBs,
    descuentosBs: calculo.descuentosBs,
    importeBaseCfBs: calculo.importeBaseCfBs,
    ivaCalculadoBs: calculo.ivaCalculadoBs,
    cuentaPucSugerida: String(raw.cuentaPucSugerida || "5.2.01.004"),
    centroCostoSugerido: String(raw.centroCostoSugerido || "CC-OPE"),
    glosaSugerida: String(raw.glosaSugerida || "Gasto registrado por IA"),
    alertaAuditoria,
  };
}
