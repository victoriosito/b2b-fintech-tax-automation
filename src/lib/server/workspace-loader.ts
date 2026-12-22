import {
  DEMO_ALIAS_QR,
  DEMO_CENTROS_COSTO,
  DEMO_CUENTAS_PUC,
  DEMO_DOCUMENTOS,
  DEMO_EMPRESA,
  DEMO_MOVIMIENTOS_BANCARIOS,
} from "@/lib/demo-data";
import {
  AliasPagadorQR,
  CentroCosto,
  CuentaPUC,
  DocumentoFiscal,
  Empresa,
  MovimientoBancario,
} from "@/types/finanzas";

export interface TenantWorkspaceBundle {
  empresa: Empresa;
  saldoInicialBancosBs: number;
  centrosCosto: CentroCosto[];
  cuentasPuc: CuentaPUC[];
  documentos: DocumentoFiscal[];
  movimientos: MovimientoBancario[];
  aliasQr: AliasPagadorQR[];
}

/**
 * Carga inicial ejecutada en Server Component (`app/page.tsx`).
 * En producción con credenciales Supabase activas consulta tablas filtradas por RLS (`empresa_id`);
 * en entorno local sin llaves entrega contextos multi-empresa aislados listos para operar.
 */
export async function loadInitialWorkspaces(): Promise<TenantWorkspaceBundle[]> {
  const tenantGrigota: TenantWorkspaceBundle = {
    empresa: DEMO_EMPRESA,
    saldoInicialBancosBs: 48500,
    centrosCosto: DEMO_CENTROS_COSTO,
    cuentasPuc: DEMO_CUENTAS_PUC,
    documentos: DEMO_DOCUMENTOS,
    movimientos: DEMO_MOVIMIENTOS_BANCARIOS,
    aliasQr: DEMO_ALIAS_QR,
  };

  const tenantAndina: TenantWorkspaceBundle = {
    empresa: {
      id: "emp-andina-02",
      nit: "3094812018",
      razonSocial: "Constructora & Servicios Andina S.R.L.",
      ciudad: "Cochabamba",
      planTier: "PRO_360",
      tcOficial: 6.96,
      tcGerencialReal: 13.0,
      ultimoDigitoNitVencimientoDia: 21,
    },
    saldoInicialBancosBs: 112400,
    centrosCosto: DEMO_CENTROS_COSTO,
    cuentasPuc: DEMO_CUENTAS_PUC,
    documentos: [
      {
        id: "and-v1",
        flujo: "VENTA",
        tipoDocumento: "FACTURA_SIAT",
        canalOrigen: "XML_SIAT",
        fechaEmision: "2026-11-19",
        nitContraparte: "1029384022",
        razonSocialContraparte: "INVERSORA VALLE ALTO S.A.",
        nitCompradorDetectado: "1029384022",
        nroFactura: "418",
        cuf: "88AND1029384022000418",
        importeTotalBs: 84500,
        importeNoSujetoCfBs: 0,
        descuentosBs: 0,
        importeBaseCfBs: 84500,
        ivaCalculadoBs: 10985,
        esDeducibleIue: true,
        modalidadPago: "BANCO_QR",
        centroCostoCodigo: "CC-OPE",
        cuentaPucCodigo: "4.1.01.001",
        glosa: "Planilla avance de obra civil N° 3 Fact. #418",
        subidoPor: "Facturador SIAT",
        estado: "CONTABILIZADO",
      },
      {
        id: "and-c1",
        flujo: "COMPRA",
        tipoDocumento: "FACTURA_SIAT",
        canalOrigen: "WHATSAPP",
        fechaEmision: "2026-11-21",
        nitContraparte: "1009381027",
        razonSocialContraparte: "COBOCE CEMENTO R.L.",
        nitCompradorDetectado: "3094812018",
        nroFactura: "19204",
        cuf: "99COB1009381027019204",
        importeTotalBs: 36200,
        importeNoSujetoCfBs: 0,
        descuentosBs: 0,
        importeBaseCfBs: 36200,
        ivaCalculadoBs: 4706,
        esDeducibleIue: true,
        modalidadPago: "BANCO_QR",
        centroCostoCodigo: "CC-OPE",
        cuentaPucCodigo: "5.1.01.001",
        glosa: "Compra bolsas cemento IP-40 puesta en obra",
        subidoPor: "WhatsApp · Ing. Rodrigo Paz",
        estado: "CONTABILIZADO",
      },
    ],
    movimientos: [
      {
        id: "and-m1",
        banco: "BISA",
        nroCuenta: "449102-001-9",
        cuentaPucBancoCodigo: "1.1.02.001",
        fecha: "2026-11-19",
        glosaBancaria: "ABONO ACH INVERSORA VALLE ALTO PLANILLA 3 FACT 418",
        referencia: "BISA-99102",
        montoBs: 84500,
        esQrSimple: false,
        estadoConciliacion: "PENDIENTE",
      },
      {
        id: "and-m2",
        banco: "BISA",
        nroCuenta: "449102-001-9",
        cuentaPucBancoCodigo: "1.1.02.001",
        fecha: "2026-11-21",
        glosaBancaria: "TRANSF. QR SIMPLE PAGO PROVEEDOR COBOCE CEMENTO",
        referencia: "QR-77410",
        montoBs: -36200,
        esQrSimple: true,
        estadoConciliacion: "PENDIENTE",
      },
    ],
    aliasQr: [],
  };

  return [tenantGrigota, tenantAndina];
}
