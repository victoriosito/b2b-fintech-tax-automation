import ExcelJS from "exceljs";
import { DocumentoFiscal, Empresa } from "@/types/finanzas";
import { round2 } from "@/lib/accounting-engine";

/**
 * Genera el archivo Excel (.xlsx) oficial estructurado bajo las columnas del
 * Registro de Compras Estándar (RCV - SIAT en Línea del SIN Bolivia).
 */
export async function generarExcelRcvComprasSiat(
  empresa: Empresa,
  documentos: DocumentoFiscal[]
): Promise<Buffer> {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = "FinShield AI LTDA. - Finanzas IA";
  workbook.created = new Date();

  const sheet = workbook.addWorksheet("RCV_Compras_SIAT");

  // Columnas oficiales del Registro de Compras Estándar SIAT
  sheet.columns = [
    { header: "NRO", key: "nro", width: 7 },
    { header: "ESPECIFICACION", key: "especificacion", width: 15 },
    { header: "NIT PROVEEDOR", key: "nitProveedor", width: 16 },
    { header: "RAZON SOCIAL PROVEEDOR", key: "razonSocial", width: 38 },
    { header: "CODIGO DE AUTORIZACION / CUF", key: "cuf", width: 36 },
    { header: "NUMERO FACTURA", key: "nroFactura", width: 16 },
    { header: "NUMERO DUI/DIM", key: "duiDim", width: 15 },
    { header: "FECHA DE FACTURA/DUI/DIM", key: "fecha", width: 18 },
    { header: "IMPORTE TOTAL COMPRA", key: "importeTotal", width: 20 },
    { header: "IMPORTE ICE", key: "ice", width: 14 },
    { header: "IMPORTE IEHD", key: "iehd", width: 14 },
    { header: "IMPORTE IPJ", key: "ipj", width: 14 },
    { header: "TASAS", key: "tasas", width: 14 },
    { header: "OTRO NO SUJETO A CREDITO FISCAL", key: "otroNoSujeto", width: 24 },
    { header: "IMPORTES EXENTOS", key: "exentos", width: 16 },
    { header: "IMPORTE COMPRAS GRAVADAS A TASA CERO", key: "tasaCero", width: 24 },
    { header: "SUBTOTAL", key: "subtotal", width: 16 },
    { header: "DESCUENTOS BONIFICACIONES Y REBAJAS SUJETAS AL IVA", key: "descuentos", width: 26 },
    { header: "IMPORTE GIFT CARD", key: "giftCard", width: 16 },
    { header: "IMPORTE BASE CF", key: "importeBaseCf", width: 18 },
    { header: "CREDITO FISCAL", key: "creditoFiscal", width: 16 },
    { header: "TIPO COMPRA", key: "tipoCompra", width: 14 },
    { header: "CODIGO DE CONTROL", key: "codigoControl", width: 18 },
  ];

  // Estilo de cabecera ejecutiva FinShield
  const headerRow = sheet.getRow(1);
  headerRow.font = { bold: true, color: { argb: "FFFFFFFF" }, size: 10 };
  headerRow.fill = {
    type: "pattern",
    pattern: "solid",
    fgColor: { argb: "FF0F172A" },
  };
  headerRow.alignment = { vertical: "middle", horizontal: "center", wrapText: true };
  headerRow.height = 28;

  // Filtrar solo compras fiscales válidas (excluye recibos sin factura y facturas con NIT erróneo)
  const comprasValidas = documentos.filter(
    (d) =>
      d.flujo === "COMPRA" &&
      d.tipoDocumento !== "RECIBO_SIN_FACTURA" &&
      d.estado === "CONTABILIZADO"
  );

  comprasValidas.forEach((doc, idx) => {
    const [yyyy, mm, dd] = doc.fechaEmision.split("-");
    const fechaSiat = dd && mm && yyyy ? `${dd}/${mm}/${yyyy}` : doc.fechaEmision;

    const esServicioBasico = doc.tipoDocumento === "SERVICIO_BASICO_TASAS";
    const tasas = esServicioBasico ? doc.importeNoSujetoCfBs : 0;
    const otroNoSujeto = !esServicioBasico ? doc.importeNoSujetoCfBs : 0;
    const subtotal = round2(doc.importeTotalBs - tasas - otroNoSujeto);

    sheet.addRow({
      nro: idx + 1,
      especificacion: 1,
      nitProveedor: doc.nitContraparte,
      razonSocial: doc.razonSocialContraparte,
      cuf: doc.cuf || doc.codigoAutorizacion || "0",
      nroFactura: doc.nroFactura,
      duiDim: "0",
      fecha: fechaSiat,
      importeTotal: doc.importeTotalBs,
      ice: 0,
      iehd: 0,
      ipj: 0,
      tasas,
      otroNoSujeto,
      exentos: 0,
      tasaCero: 0,
      subtotal,
      descuentos: doc.descuentosBs,
      giftCard: 0,
      importeBaseCf: doc.importeBaseCfBs,
      creditoFiscal: doc.ivaCalculadoBs,
      tipoCompra: 1, // 1 = Compras para mercado interno con destino a actividades gravadas
      codigoControl: "0",
    });
  });

  // Hoja 2: Resumen de Auditoría Interna FinShield (incluye las observadas / sin factura)
  const auditSheet = workbook.addWorksheet("Auditoria_FinShield");
  auditSheet.columns = [
    { header: "EMPRESA", key: "empresa", width: 35 },
    { header: "NIT EMPRESA", key: "nit", width: 16 },
    { header: "CONCEPTO", key: "concepto", width: 38 },
    { header: "MONTO BS", key: "monto", width: 18 },
  ];
  auditSheet.getRow(1).font = { bold: true };

  const totalBaseCf = round2(
    comprasValidas.reduce((acc, c) => acc + c.importeBaseCfBs, 0)
  );
  const totalCf = round2(
    comprasValidas.reduce((acc, c) => acc + c.ivaCalculadoBs, 0)
  );
  const observadas = documentos.filter(
    (d) =>
      d.flujo === "COMPRA" &&
      (d.tipoDocumento === "RECIBO_SIN_FACTURA" || d.estado === "OBSERVADO_NIT")
  );
  const totalObservado = round2(
    observadas.reduce((acc, c) => acc + c.importeTotalBs, 0)
  );

  auditSheet.addRow({
    empresa: empresa.razonSocial,
    nit: empresa.nit,
    concepto: `Compras válidas para RCV (${comprasValidas.length} facturas)`,
    monto: totalBaseCf,
  });
  auditSheet.addRow({
    empresa: empresa.razonSocial,
    nit: empresa.nit,
    concepto: "Crédito Fiscal IVA 13% respaldado",
    monto: totalCf,
  });
  auditSheet.addRow({
    empresa: empresa.razonSocial,
    nit: empresa.nit,
    concepto: `Gastos excluidos del RCV por auditoría IA (${observadas.length} docs)`,
    monto: totalObservado,
  });

  const arrayBuffer = await workbook.xlsx.writeBuffer();
  return Buffer.from(arrayBuffer);
}
