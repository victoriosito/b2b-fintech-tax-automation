import { NextRequest, NextResponse } from "next/server";
import {
  extractDocumentWithGemini,
  parseSiatXmlBolivia,
} from "@/lib/siat-extractor";
import { calcularImpuestosBolivianos } from "@/lib/accounting-engine";
import { ResultadoExtraccionIA } from "@/types/finanzas";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const {
      mode,
      xmlContent,
      base64Data,
      mimeType,
      fileName,
      nitEmpresaEsperado = "1028495023",
    } = body as {
      mode?: "XML" | "FILE";
      xmlContent?: string;
      base64Data?: string;
      mimeType?: string;
      fileName?: string;
      nitEmpresaEsperado?: string;
    };

    // 1. Si es XML del SIAT -> Costo USD 0, determinístico instantáneo
    if (mode === "XML" || (fileName && fileName.toLowerCase().endsWith(".xml"))) {
      const xml =
        xmlContent ||
        (base64Data ? Buffer.from(base64Data, "base64").toString("utf-8") : "");
      const resultado = parseSiatXmlBolivia(xml, nitEmpresaEsperado);
      return NextResponse.json({ ok: true, data: resultado });
    }

    // 2. Si es Imagen o PDF -> Gemini 2.5 Flash Multimodal
    if (base64Data && mimeType) {
      try {
        const resultado = await extractDocumentWithGemini({
          base64Data,
          mimeType,
          nitEmpresaEsperado,
        });
        return NextResponse.json({ ok: true, data: resultado });
      } catch (err) {
        const msg = err instanceof Error ? err.message : "";
        // Fallback de demostración local si aún no se configuró GEMINI_API_KEY
        if (msg === "GEMINI_API_KEY_MISSING") {
          const calc = calcularImpuestosBolivianos({
            tipoDocumento: "FACTURA_SIAT",
            importeTotalBs: 740,
            importeNoSujetoCfBs: 0,
            descuentosBs: 0,
          });
          const demoFallback: ResultadoExtraccionIA = {
            metodoExtraccion: "DEMO_SIMULADO",
            tipoDocumento: "FACTURA_SIAT",
            flujo: "COMPRA",
            fechaEmision: new Date().toISOString().slice(0, 10),
            nitEmisor: "1020771028",
            razonSocialEmisor: `PROVEEDOR DETECTADO (${fileName || "Foto Factura"})`,
            nitCompradorDetectado: nitEmpresaEsperado,
            nroFactura: String(Math.floor(1000 + Math.random() * 9000)),
            cuf: `DEMO99SIAT${Date.now()}`,
            importeTotalBs: calc.importeTotalBs,
            importeNoSujetoCfBs: calc.importeNoSujetoCfBs,
            descuentosBs: calc.descuentosBs,
            importeBaseCfBs: calc.importeBaseCfBs,
            ivaCalculadoBs: calc.ivaCalculadoBs,
            cuentaPucSugerida: "5.2.01.004",
            centroCostoSugerido: "CC-OPE",
            glosaSugerida: `Compra extraída de ${fileName || "imagen"} (Modo Demo sin GEMINI_API_KEY)`,
          };
          return NextResponse.json({ ok: true, data: demoFallback });
        }
        throw err;
      }
    }

    return NextResponse.json(
      { ok: false, error: "Envía un archivo XML, PDF o imagen válida." },
      { status: 400 }
    );
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Error procesando documento";
    return NextResponse.json({ ok: false, error: message }, { status: 422 });
  }
}
