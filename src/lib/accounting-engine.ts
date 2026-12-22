import {
  ComprobanteContable,
  CuentaPUC,
  DocumentoFiscal,
  FilaSumasYSaldos,
  LineaAsiento,
  ResumenImpuestosMes,
  TipoDocumento,
} from "@/types/finanzas";

export function round2(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

/**
 * Regla tributaria boliviana determinística (Cero IA en aritmética):
 * - Factura estándar SIAT: Base CF = Total - NoSujeto - Descuentos; IVA = 13% de Base CF
 * - Combustible (Ley 317): Base CF = 70% de (Total - Descuentos); IVA = 13% de ese 70%
 * - Servicios básicos (CRE/DELAPAZ/ELFEC): Resta tasas de aseo/alumbrado antes del 13%
 * - Recibo sin factura: Base CF = 0, IVA = 0, No Deducible IUE (salvo retención aparte)
 */
export function calcularImpuestosBolivianos(params: {
  tipoDocumento: TipoDocumento;
  importeTotalBs: number;
  importeNoSujetoCfBs?: number;
  descuentosBs?: number;
}) {
  const total = round2(Math.max(0, params.importeTotalBs));
  const descuentos = round2(Math.max(0, params.descuentosBs ?? 0));
  const noSujetoInput = round2(Math.max(0, params.importeNoSujetoCfBs ?? 0));

  if (params.tipoDocumento === "RECIBO_SIN_FACTURA") {
    return {
      importeTotalBs: total,
      importeNoSujetoCfBs: total,
      descuentosBs: 0,
      importeBaseCfBs: 0,
      ivaCalculadoBs: 0,
      esDeducibleIue: false,
    };
  }

  if (params.tipoDocumento === "FACTURA_COMBUSTIBLE_70") {
    const liquido = round2(Math.max(0, total - descuentos));
    const importeBaseCfBs = round2(liquido * 0.7);
    const importeNoSujetoCfBs = round2(liquido - importeBaseCfBs);
    const ivaCalculadoBs = round2(importeBaseCfBs * 0.13);
    return {
      importeTotalBs: total,
      importeNoSujetoCfBs,
      descuentosBs: descuentos,
      importeBaseCfBs,
      ivaCalculadoBs,
      esDeducibleIue: true,
    };
  }

  // FACTURA_SIAT o SERVICIO_BASICO_TASAS
  const importeBaseCfBs = round2(Math.max(0, total - noSujetoInput - descuentos));
  const ivaCalculadoBs = round2(importeBaseCfBs * 0.13);

  return {
    importeTotalBs: total,
    importeNoSujetoCfBs: noSujetoInput,
    descuentosBs: descuentos,
    importeBaseCfBs,
    ivaCalculadoBs,
    esDeducibleIue: true,
  };
}

/**
 * Genera un Comprobante Contable en Partida Doble exacta (Debe = Haber)
 * bajo el Plan Único de Cuentas (PUC) boliviano.
 */
export function generarComprobanteDesdeDocumento(
  doc: DocumentoFiscal,
  cuentasPuc: CuentaPUC[],
  secuencia: number,
  cuentaBancoDefault = "1.1.02.001"
): ComprobanteContable {
  const buscarNombre = (codigo: string) =>
    cuentasPuc.find((c) => c.codigo === codigo)?.nombre ?? `Cuenta ${codigo}`;

  const mesPrefijo = doc.fechaEmision.slice(0, 7).replace("-", "");
  const correlativoNum = String(secuencia).padStart(4, "0");

  const lineas: LineaAsiento[] = [];
  let tipoComprobante: "INGRESO" | "EGRESO" | "TRASPASO" = "EGRESO";

  if (doc.flujo === "COMPRA") {
    tipoComprobante = doc.modalidadPago === "POR_PAGAR" ? "TRASPASO" : "EGRESO";
    const cuentaContraCodigo =
      doc.modalidadPago === "CAJA_CHICA"
        ? "1.1.01.002"
        : doc.modalidadPago === "POR_PAGAR"
        ? "2.1.01.001"
        : cuentaBancoDefault;

    // Si el NIT comprador está observado o es recibo sin factura, no computa Crédito Fiscal IVA
    const ivaAplicable =
      doc.estado === "OBSERVADO_NIT" || doc.tipoDocumento === "RECIBO_SIN_FACTURA"
        ? 0
        : doc.ivaCalculadoBs;

    const gastoNeto = round2(doc.importeTotalBs - ivaAplicable);
    const cuentaGastoFinal =
      doc.tipoDocumento === "RECIBO_SIN_FACTURA" || doc.estado === "OBSERVADO_NIT"
        ? "5.2.02.001"
        : doc.cuentaPucCodigo;

    lineas.push({
      cuentaCodigo: cuentaGastoFinal,
      cuentaNombre: buscarNombre(cuentaGastoFinal),
      centroCostoCodigo: doc.centroCostoCodigo,
      glosaLinea: doc.glosa,
      debeBs: gastoNeto,
      haberBs: 0,
    });

    if (ivaAplicable > 0) {
      lineas.push({
        cuentaCodigo: "1.1.04.001",
        cuentaNombre: buscarNombre("1.1.04.001"),
        glosaLinea: `CF IVA 13% Fact. #${doc.nroFactura} - ${doc.razonSocialContraparte}`,
        debeBs: ivaAplicable,
        haberBs: 0,
      });
    }

    lineas.push({
      cuentaCodigo: cuentaContraCodigo,
      cuentaNombre: buscarNombre(cuentaContraCodigo),
      glosaLinea: `Pago/Registro ${doc.razonSocialContraparte}`,
      debeBs: 0,
      haberBs: doc.importeTotalBs,
    });
  } else {
    // VENTA CON FACTURA SIAT EN BOLIVIA:
    // Debe: Banco/CxC (100%) + IT Gasto (3%)
    // Haber: Ingresos por Ventas (87%) + Débito Fiscal IVA (13%) + IT por Pagar (3%)
    tipoComprobante = doc.modalidadPago === "POR_COBRAR" ? "TRASPASO" : "INGRESO";
    const cuentaCobro =
      doc.modalidadPago === "POR_COBRAR" ? "1.1.03.001" : cuentaBancoDefault;

    const debitoIva = round2(doc.importeTotalBs * 0.13);
    const ingresoNeto87 = round2(doc.importeTotalBs - debitoIva);
    const impuestoIt3 = round2(doc.importeTotalBs * 0.03);

    lineas.push({
      cuentaCodigo: cuentaCobro,
      cuentaNombre: buscarNombre(cuentaCobro),
      glosaLinea: `Cobro/Cargo Fact. #${doc.nroFactura} - ${doc.razonSocialContraparte}`,
      debeBs: doc.importeTotalBs,
      haberBs: 0,
    });

    lineas.push({
      cuentaCodigo: "5.2.01.006",
      cuentaNombre: buscarNombre("5.2.01.006"),
      centroCostoCodigo: "CC-COM",
      glosaLinea: `IT 3% Fact. #${doc.nroFactura}`,
      debeBs: impuestoIt3,
      haberBs: 0,
    });

    lineas.push({
      cuentaCodigo: doc.cuentaPucCodigo || "4.1.01.001",
      cuentaNombre: buscarNombre(doc.cuentaPucCodigo || "4.1.01.001"),
      centroCostoCodigo: doc.centroCostoCodigo || "CC-COM",
      glosaLinea: doc.glosa,
      debeBs: 0,
      haberBs: ingresoNeto87,
    });

    lineas.push({
      cuentaCodigo: "2.1.02.001",
      cuentaNombre: buscarNombre("2.1.02.001"),
      glosaLinea: `DF IVA 13% Fact. #${doc.nroFactura}`,
      debeBs: 0,
      haberBs: debitoIva,
    });

    lineas.push({
      cuentaCodigo: "2.1.02.002",
      cuentaNombre: buscarNombre("2.1.02.002"),
      glosaLinea: `IT por Pagar 3% Fact. #${doc.nroFactura}`,
      debeBs: 0,
      haberBs: impuestoIt3,
    });
  }

  // Verificación determinística estricta Debe = Haber
  const sumaDebe = round2(lineas.reduce((acc, l) => acc + l.debeBs, 0));
  const sumaHaber = round2(lineas.reduce((acc, l) => acc + l.haberBs, 0));
  if (sumaDebe !== sumaHaber) {
    throw new Error(
      `Error aritmético bloqueado: Debe (Bs ${sumaDebe}) !== Haber (Bs ${sumaHaber})`
    );
  }

  const prefijoTipo =
    tipoComprobante === "INGRESO"
      ? "CI"
      : tipoComprobante === "EGRESO"
      ? "CE"
      : "CT";

  return {
    id: `comp-${doc.id}`,
    numeroCorrelativo: `${prefijoTipo}-${mesPrefijo}-${correlativoNum}`,
    tipo: tipoComprobante,
    fecha: doc.fechaEmision,
    glosa: `${doc.glosa} (${doc.razonSocialContraparte})`,
    origen: "AUTOMATICO_IA",
    documentoId: doc.id,
    estado: doc.estado === "OBSERVADO_NIT" ? "BORRADOR" : "APROBADO",
    lineas,
  };
}

export function calcularBalanceSumasYSaldos(
  comprobantes: ComprobanteContable[],
  cuentasPuc: CuentaPUC[]
): FilaSumasYSaldos[] {
  const mapa = new Map<string, { debe: number; haber: number }>();

  for (const comp of comprobantes) {
    if (comp.estado !== "APROBADO") continue;
    for (const l of comp.lineas) {
      const actual = mapa.get(l.cuentaCodigo) ?? { debe: 0, haber: 0 };
      actual.debe = round2(actual.debe + l.debeBs);
      actual.haber = round2(actual.haber + l.haberBs);
      mapa.set(l.cuentaCodigo, actual);
    }
  }

  const resultado: FilaSumasYSaldos[] = [];
  for (const cuenta of cuentasPuc) {
    const mov = mapa.get(cuenta.codigo);
    if (!mov || (mov.debe === 0 && mov.haber === 0)) continue;
    const diff = round2(mov.debe - mov.haber);
    resultado.push({
      codigo: cuenta.codigo,
      nombre: cuenta.nombre,
      tipo: cuenta.tipo,
      sumaDebeBs: mov.debe,
      sumaHaberBs: mov.haber,
      saldoDeudorBs: diff > 0 ? diff : 0,
      saldoAcreedorBs: diff < 0 ? Math.abs(diff) : 0,
    });
  }

  return resultado.sort((a, b) => a.codigo.localeCompare(b.codigo));
}

export function calcularTermometroImpuestos(
  documentos: DocumentoFiscal[]
): ResumenImpuestosMes {
  let ventasTotalesBs = 0;
  let comprasConFacturaBs = 0;
  let gastosSinFacturaNoDeduciblesBs = 0;
  let ivaDebitoFiscalBs = 0;
  let ivaCreditoFiscalBs = 0;

  for (const d of documentos) {
    if (d.estado === "ANULADO_SIN") continue;
    if (d.flujo === "VENTA") {
      ventasTotalesBs = round2(ventasTotalesBs + d.importeTotalBs);
      ivaDebitoFiscalBs = round2(ivaDebitoFiscalBs + round2(d.importeTotalBs * 0.13));
    } else {
      if (d.tipoDocumento === "RECIBO_SIN_FACTURA" || d.estado === "OBSERVADO_NIT") {
        gastosSinFacturaNoDeduciblesBs = round2(
          gastosSinFacturaNoDeduciblesBs + d.importeTotalBs
        );
      } else {
        comprasConFacturaBs = round2(comprasConFacturaBs + d.importeTotalBs);
        ivaCreditoFiscalBs = round2(ivaCreditoFiscalBs + d.ivaCalculadoBs);
      }
    }
  }

  const diferenciaIva = round2(ivaDebitoFiscalBs - ivaCreditoFiscalBs);
  const saldoIvaAPagarBs = diferenciaIva > 0 ? diferenciaIva : 0;
  const saldoIvaAFavorContribuyenteBs = diferenciaIva < 0 ? Math.abs(diferenciaIva) : 0;
  const itPorPagar3PorcientoBs = round2(ventasTotalesBs * 0.03);

  return {
    ventasTotalesBs,
    comprasConFacturaBs,
    gastosSinFacturaNoDeduciblesBs,
    ivaDebitoFiscalBs,
    ivaCreditoFiscalBs,
    saldoIvaAPagarBs,
    saldoIvaAFavorContribuyenteBs,
    itPorPagar3PorcientoBs,
    totalImpuestosEstimadosMesBs: round2(saldoIvaAPagarBs + itPorPagar3PorcientoBs),
  };
}
