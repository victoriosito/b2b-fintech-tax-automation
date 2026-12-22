export type TipoCuentaPUC =
  | "ACTIVO"
  | "PASIVO"
  | "PATRIMONIO"
  | "INGRESO"
  | "COSTO"
  | "GASTO";

export type TipoDocumento =
  | "FACTURA_SIAT"
  | "FACTURA_COMBUSTIBLE_70"
  | "SERVICIO_BASICO_TASAS"
  | "RECIBO_SIN_FACTURA";

export type FlujoDocumento = "COMPRA" | "VENTA";

export type ModalidadPago =
  | "BANCO_QR"
  | "CAJA_CHICA"
  | "POR_PAGAR"
  | "POR_COBRAR";

export type EstadoDocumento =
  | "CONTABILIZADO"
  | "OBSERVADO_NIT"
  | "PENDIENTE"
  | "ANULADO_SIN";

export interface Empresa {
  id: string;
  nit: string;
  razonSocial: string;
  ciudad: string;
  planTier: "PYME_LITE" | "PRO_360" | "CORP_ULTRA";
  tcOficial: number;
  tcGerencialReal: number;
  ultimoDigitoNitVencimientoDia: number;
}

export interface CuentaPUC {
  id: string;
  codigo: string;
  nombre: string;
  tipo: TipoCuentaPUC;
  esImputable: boolean;
}

export interface CentroCosto {
  id: string;
  codigo: string;
  nombre: string;
  presupuestoMensualBs: number;
}

export interface DocumentoFiscal {
  id: string;
  flujo: FlujoDocumento;
  tipoDocumento: TipoDocumento;
  canalOrigen: "WHATSAPP" | "EMAIL" | "XML_SIAT" | "PANEL_WEB";
  fechaEmision: string; // YYYY-MM-DD
  nitContraparte: string;
  razonSocialContraparte: string;
  nitCompradorDetectado?: string;
  nroFactura: string;
  cuf?: string;
  codigoAutorizacion?: string;
  importeTotalBs: number;
  importeNoSujetoCfBs: number; // Tasas CRE/ELFEC, ICE, IEHD o 30% combustible
  descuentosBs: number;
  importeBaseCfBs: number;
  ivaCalculadoBs: number;
  esDeducibleIue: boolean;
  modalidadPago: ModalidadPago;
  centroCostoCodigo: string;
  cuentaPucCodigo: string;
  glosa: string;
  subidoPor: string;
  observacionAuditoria?: string;
  estado: EstadoDocumento;
}

export interface MovimientoBancario {
  id: string;
  banco: "BCP" | "BNB" | "MERCANTIL" | "BISA" | "UNION";
  nroCuenta: string;
  cuentaPucBancoCodigo: string;
  fecha: string;
  glosaBancaria: string;
  referencia: string;
  montoBs: number; // (+) Abono / (-) Débito
  esQrSimple: boolean;
  remitenteDetectado?: string;
  estadoConciliacion: "PENDIENTE" | "SUGERIDO_IA" | "CONCILIADO";
  documentoConciliadoId?: string;
  reglaMatch?: string;
}

export interface AliasPagadorQR {
  patronRemitente: string;
  nitAsociado: string;
  razonSocialAsociada: string;
}

export interface LineaAsiento {
  cuentaCodigo: string;
  cuentaNombre: string;
  centroCostoCodigo?: string;
  glosaLinea?: string;
  debeBs: number;
  haberBs: number;
}

export interface ComprobanteContable {
  id: string;
  numeroCorrelativo: string;
  tipo: "INGRESO" | "EGRESO" | "TRASPASO";
  fecha: string;
  glosa: string;
  origen: "AUTOMATICO_IA" | "CONCILIACION_BANCARIA" | "MANUAL_CONTADOR";
  documentoId?: string;
  estado: "APROBADO" | "BORRADOR";
  lineas: LineaAsiento[];
}

export interface FilaSumasYSaldos {
  codigo: string;
  nombre: string;
  tipo: TipoCuentaPUC;
  sumaDebeBs: number;
  sumaHaberBs: number;
  saldoDeudorBs: number;
  saldoAcreedorBs: number;
}

export interface ResumenImpuestosMes {
  ventasTotalesBs: number;
  comprasConFacturaBs: number;
  gastosSinFacturaNoDeduciblesBs: number;
  ivaDebitoFiscalBs: number;
  ivaCreditoFiscalBs: number;
  saldoIvaAPagarBs: number;
  saldoIvaAFavorContribuyenteBs: number;
  itPorPagar3PorcientoBs: number;
  totalImpuestosEstimadosMesBs: number;
}

export interface ResultadoExtraccionIA {
  metodoExtraccion: "XML_SIAT_GRATIS" | "GEMINI_FLASH_VISION" | "DEMO_SIMULADO";
  tipoDocumento: TipoDocumento;
  flujo: FlujoDocumento;
  fechaEmision: string;
  nitEmisor: string;
  razonSocialEmisor: string;
  nitCompradorDetectado: string;
  nroFactura: string;
  cuf: string;
  importeTotalBs: number;
  importeNoSujetoCfBs: number;
  descuentosBs: number;
  importeBaseCfBs: number;
  ivaCalculadoBs: number;
  cuentaPucSugerida: string;
  centroCostoSugerido: string;
  glosaSugerida: string;
  alertaAuditoria?: string;
}
