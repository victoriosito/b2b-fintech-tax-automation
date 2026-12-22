"use client";

import React, { useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { CheckCircle2 } from "lucide-react";
import { ActiveModule, AppShell } from "@/components/shell/AppShell";
import { OverviewTreasuryView } from "@/components/views/OverviewTreasuryView";
import { InboxCaptureView } from "@/components/views/InboxCaptureView";
import { ReconciliationView } from "@/components/views/ReconciliationView";
import { AccountingPucView } from "@/components/views/AccountingPucView";
import { DocumentInspectorDrawer } from "@/components/views/DocumentInspectorDrawer";
import { TenantWorkspaceBundle } from "@/lib/server/workspace-loader";
import { SAMPLE_SIAT_XML_BOLIVIA } from "@/lib/demo-data";
import {
  calcularBalanceSumasYSaldos,
  calcularImpuestosBolivianos,
  calcularTermometroImpuestos,
  generarComprobanteDesdeDocumento,
  round2,
} from "@/lib/accounting-engine";
import { parseExtractoCsvBoliviano } from "@/lib/reconciliation-engine";
import {
  ComprobanteContable,
  DocumentoFiscal,
  ModalidadPago,
  MovimientoBancario,
  ResultadoExtraccionIA,
} from "@/types/finanzas";

interface WorkspaceClientProps {
  initialWorkspaces: TenantWorkspaceBundle[];
}

interface TenantRuntimeState {
  documentos: DocumentoFiscal[];
  movimientos: MovimientoBancario[];
  comprobantesManuales: ComprobanteContable[];
  tcReal: number;
}

export function WorkspaceClient({ initialWorkspaces }: WorkspaceClientProps) {
  const [activeEmpresaId, setActiveEmpresaId] = useState<string>(
    initialWorkspaces[0].empresa.id
  );
  const [activeModule, setActiveModule] =
    useState<ActiveModule>("CAJA_IMPUESTOS");
  const [monedaVista, setMonedaVista] = useState<"BS_OFICIAL" | "USD_REAL">(
    "BS_OFICIAL"
  );

  // Estado aislado por empresa_id (Multi-Tenant limpio)
  const [tenantStates, setTenantStates] = useState<
    Record<string, TenantRuntimeState>
  >(() => {
    const map: Record<string, TenantRuntimeState> = {};
    for (const w of initialWorkspaces) {
      map[w.empresa.id] = {
        documentos: w.documentos,
        movimientos: w.movimientos,
        comprobantesManuales: [],
        tcReal: w.empresa.tcGerencialReal,
      };
    }
    return map;
  });

  const [inspectedDoc, setInspectedDoc] = useState<DocumentoFiscal | null>(null);
  const [procesandoIA, setProcesandoIA] = useState(false);
  const [conciliando, setConciliando] = useState(false);
  const [exportandoRcv, setExportandoRcv] = useState(false);
  const [ultimaExtraccion, setUltimaExtraccion] =
    useState<ResultadoExtraccionIA | null>(null);
  const [modalidadPagoNueva, setModalidadPagoNueva] =
    useState<ModalidadPago>("BANCO_QR");
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const notify = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 4000);
  };

  const bundleBase = useMemo(
    () =>
      initialWorkspaces.find((w) => w.empresa.id === activeEmpresaId) ??
      initialWorkspaces[0],
    [initialWorkspaces, activeEmpresaId]
  );

  const current = tenantStates[activeEmpresaId];
  const empresa = bundleBase.empresa;

  const updateCurrentTenant = (
    updater: (prev: TenantRuntimeState) => TenantRuntimeState
  ) => {
    setTenantStates((prev) => ({
      ...prev,
      [activeEmpresaId]: updater(prev[activeEmpresaId]),
    }));
  };

  // Cálculos determinísticos en memoria del tenant activo
  const comprobantes = useMemo(() => {
    const auto = current.documentos.map((doc, idx) =>
      generarComprobanteDesdeDocumento(doc, bundleBase.cuentasPuc, idx + 1)
    );
    return [...current.comprobantesManuales, ...auto];
  }, [current.documentos, current.comprobantesManuales, bundleBase.cuentasPuc]);

  const sumasYSaldos = useMemo(
    () => calcularBalanceSumasYSaldos(comprobantes, bundleBase.cuentasPuc),
    [comprobantes, bundleBase.cuentasPuc]
  );

  const impuestosMes = useMemo(
    () => calcularTermometroImpuestos(current.documentos),
    [current.documentos]
  );

  const flujoBancosBs = useMemo(
    () => round2(current.movimientos.reduce((acc, m) => acc + m.montoBs, 0)),
    [current.movimientos]
  );
  const cajaDisponibleHoyBs = round2(
    bundleBase.saldoInicialBancosBs + flujoBancosBs
  );
  const cuentasPorCobrarBs = useMemo(
    () =>
      round2(
        current.documentos
          .filter((d) => d.flujo === "VENTA" && d.modalidadPago === "POR_COBRAR")
          .reduce((acc, d) => acc + d.importeTotalBs, 0)
      ),
    [current.documentos]
  );

  const pendientesConciliar = current.movimientos.filter(
    (m) => m.estadoConciliacion !== "CONCILIADO"
  ).length;
  const observadosSin = current.documentos.filter(
    (d) => d.estado === "OBSERVADO_NIT"
  ).length;

  const inspectedComprobante = useMemo(
    () =>
      inspectedDoc
        ? comprobantes.find((c) => c.documentoId === inspectedDoc.id) ?? null
        : null,
    [inspectedDoc, comprobantes]
  );

  // =========================================================================
  // HANDLERS CONECTADOS A ENDPOINTS DE SERVIDOR (/api/*)
  // =========================================================================

  const handleProbarXmlSiat = async () => {
    setProcesandoIA(true);
    try {
      const xmlAdaptado = SAMPLE_SIAT_XML_BOLIVIA.replace(
        "1028495023",
        empresa.nit
      );
      const res = await fetch("/api/extract", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "XML",
          xmlContent: xmlAdaptado,
          nitEmpresaEsperado: empresa.nit,
        }),
      });
      const json = await res.json();
      if (json.ok) {
        setUltimaExtraccion(json.data);
        notify("XML SIAT validado sin costo de inferencia.");
      }
    } finally {
      setProcesandoIA(false);
    }
  };

  const handleSubirArchivo = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setProcesandoIA(true);
    try {
      const arrayBuf = await file.arrayBuffer();
      const bytes = new Uint8Array(arrayBuf);
      let binary = "";
      bytes.forEach((b) => (binary += String.fromCharCode(b)));
      const base64Data = btoa(binary);

      const res = await fetch("/api/extract", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: file.name.toLowerCase().endsWith(".xml") ? "XML" : "FILE",
          base64Data,
          mimeType: file.type || "application/octet-stream",
          fileName: file.name,
          nitEmpresaEsperado: empresa.nit,
        }),
      });
      const json = await res.json();
      if (json.ok) {
        setUltimaExtraccion(json.data);
        notify(`Documento "${file.name}" procesado.`);
      } else {
        notify(`Error: ${json.error}`);
      }
    } finally {
      setProcesandoIA(false);
      e.target.value = "";
    }
  };

  const handleSimularPreset = (
    preset: "GASOLINA_70" | "LUZ_TASAS" | "RECIBO_CALLE" | "NIT_ERRONEO"
  ) => {
    if (preset === "GASOLINA_70") {
      const c = calcularImpuestosBolivianos({
        tipoDocumento: "FACTURA_COMBUSTIBLE_70",
        importeTotalBs: 500,
      });
      setUltimaExtraccion({
        metodoExtraccion: "GEMINI_FLASH_VISION",
        tipoDocumento: "FACTURA_COMBUSTIBLE_70",
        flujo: "COMPRA",
        fechaEmision: "2026-11-27",
        nitEmisor: "1015482021",
        razonSocialEmisor: "SURTIDOR CRISTO REDENTOR S.R.L.",
        nitCompradorDetectado: empresa.nit,
        nroFactura: "44820",
        cuf: `GAS70-${Date.now()}`,
        importeTotalBs: c.importeTotalBs,
        importeNoSujetoCfBs: c.importeNoSujetoCfBs,
        descuentosBs: 0,
        importeBaseCfBs: c.importeBaseCfBs,
        ivaCalculadoBs: c.ivaCalculadoBs,
        cuentaPucSugerida: "5.2.01.002",
        centroCostoSugerido: "CC-LOG",
        glosaSugerida: "Carga combustible unidad logística (Ley 317 base 70%)",
      });
    } else if (preset === "LUZ_TASAS") {
      const c = calcularImpuestosBolivianos({
        tipoDocumento: "SERVICIO_BASICO_TASAS",
        importeTotalBs: 980,
        importeNoSujetoCfBs: 180,
      });
      setUltimaExtraccion({
        metodoExtraccion: "GEMINI_FLASH_VISION",
        tipoDocumento: "SERVICIO_BASICO_TASAS",
        flujo: "COMPRA",
        fechaEmision: "2026-11-27",
        nitEmisor: "1028190024",
        razonSocialEmisor: "CRE R.L. - SUMINISTRO ELÉCTRICO",
        nitCompradorDetectado: empresa.nit,
        nroFactura: "881920",
        cuf: `CRE-${Date.now()}`,
        importeTotalBs: c.importeTotalBs,
        importeNoSujetoCfBs: c.importeNoSujetoCfBs,
        descuentosBs: 0,
        importeBaseCfBs: c.importeBaseCfBs,
        ivaCalculadoBs: c.ivaCalculadoBs,
        cuentaPucSugerida: "5.2.01.001",
        centroCostoSugerido: "CC-OPE",
        glosaSugerida: "Suministro eléctrico (descuenta Bs 180 tasas municipales)",
      });
    } else if (preset === "RECIBO_CALLE") {
      setUltimaExtraccion({
        metodoExtraccion: "GEMINI_FLASH_VISION",
        tipoDocumento: "RECIBO_SIN_FACTURA",
        flujo: "COMPRA",
        fechaEmision: "2026-11-27",
        nitEmisor: "0",
        razonSocialEmisor: "Servicio Mensajería Urbana (Recibo S/F)",
        nitCompradorDetectado: "",
        nroFactura: "REC-088",
        cuf: "",
        importeTotalBs: 95,
        importeNoSujetoCfBs: 95,
        descuentosBs: 0,
        importeBaseCfBs: 0,
        ivaCalculadoBs: 0,
        cuentaPucSugerida: "5.2.02.001",
        centroCostoSugerido: "CC-COM",
        glosaSugerida: "Despacho urgente muestras comerciales (No deducible IUE)",
        alertaAuditoria:
          "Documento interno sin factura fiscal: impacta flujo de caja pero se excluye del RCV SIAT.",
      });
    } else {
      const c = calcularImpuestosBolivianos({
        tipoDocumento: "FACTURA_SIAT",
        importeTotalBs: 620,
      });
      setUltimaExtraccion({
        metodoExtraccion: "GEMINI_FLASH_VISION",
        tipoDocumento: "FACTURA_SIAT",
        flujo: "COMPRA",
        fechaEmision: "2026-11-27",
        nitEmisor: "1029384011",
        razonSocialEmisor: "FERRETERÍA AMERICANA S.R.L.",
        nitCompradorDetectado: "7781920",
        nroFactura: "9102",
        cuf: `ERRNIT-${Date.now()}`,
        importeTotalBs: c.importeTotalBs,
        importeNoSujetoCfBs: 0,
        descuentosBs: 0,
        importeBaseCfBs: c.importeBaseCfBs,
        ivaCalculadoBs: c.ivaCalculadoBs,
        cuentaPucSugerida: "5.2.01.004",
        centroCostoSugerido: "CC-OPE",
        glosaSugerida: "Compra insumos menores almacén",
        alertaAuditoria: `NIT en factura (7781920) difiere del NIT corporativo (${empresa.nit}). Crédito Fiscal bloqueado preventivamente.`,
      });
    }
  };

  const handleConfirmarExtraccion = () => {
    if (!ultimaExtraccion) return;
    const tieneErrorNit =
      ultimaExtraccion.tipoDocumento !== "RECIBO_SIN_FACTURA" &&
      Boolean(ultimaExtraccion.nitCompradorDetectado) &&
      ultimaExtraccion.nitCompradorDetectado !== empresa.nit;

    const nuevoDoc: DocumentoFiscal = {
      id: `doc-${Date.now()}`,
      flujo: ultimaExtraccion.flujo,
      tipoDocumento: ultimaExtraccion.tipoDocumento,
      canalOrigen:
        ultimaExtraccion.metodoExtraccion === "XML_SIAT_GRATIS"
          ? "XML_SIAT"
          : "WHATSAPP",
      fechaEmision: ultimaExtraccion.fechaEmision,
      nitContraparte: ultimaExtraccion.nitEmisor,
      razonSocialContraparte: ultimaExtraccion.razonSocialEmisor,
      nitCompradorDetectado: ultimaExtraccion.nitCompradorDetectado,
      nroFactura: ultimaExtraccion.nroFactura,
      cuf: ultimaExtraccion.cuf,
      importeTotalBs: ultimaExtraccion.importeTotalBs,
      importeNoSujetoCfBs: ultimaExtraccion.importeNoSujetoCfBs,
      descuentosBs: ultimaExtraccion.descuentosBs,
      importeBaseCfBs: ultimaExtraccion.importeBaseCfBs,
      ivaCalculadoBs: ultimaExtraccion.ivaCalculadoBs,
      esDeducibleIue:
        ultimaExtraccion.tipoDocumento !== "RECIBO_SIN_FACTURA" && !tieneErrorNit,
      modalidadPago: modalidadPagoNueva,
      centroCostoCodigo: ultimaExtraccion.centroCostoSugerido,
      cuentaPucCodigo: ultimaExtraccion.cuentaPucSugerida,
      glosa: ultimaExtraccion.glosaSugerida,
      subidoPor: "WhatsApp Cloud API",
      observacionAuditoria: ultimaExtraccion.alertaAuditoria,
      estado: tieneErrorNit ? "OBSERVADO_NIT" : "CONTABILIZADO",
    };

    updateCurrentTenant((prev) => ({
      ...prev,
      documentos: [nuevoDoc, ...prev.documentos],
    }));
    setUltimaExtraccion(null);
    notify("Comprobante registrado y asiento PUC cuadrado.");
  };

  const handleEjecutarConciliacion = async () => {
    setConciliando(true);
    try {
      const res = await fetch("/api/conciliar", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          empresaId: empresa.id,
          movimientos: current.movimientos,
          documentos: current.documentos,
          aliasQr: bundleBase.aliasQr,
        }),
      });
      const json = await res.json();
      if (json.ok) {
        updateCurrentTenant((prev) => ({
          ...prev,
          movimientos: json.movimientos,
        }));
        notify(
          `Cruce finalizado: ${json.stats.totalConciliados} conciliados y ${json.stats.totalSugeridos} sugeridos.`
        );
      }
    } finally {
      setConciliando(false);
    }
  };

  const handleAprobarSugerido = (movId: string) => {
    updateCurrentTenant((prev) => ({
      ...prev,
      movimientos: prev.movimientos.map((m) =>
        m.id === movId ? { ...m, estadoConciliacion: "CONCILIADO" } : m
      ),
    }));
    notify("Partida bancaria confirmada.");
  };

  const handleCrearGastoBancario = (mov: MovimientoBancario) => {
    const montoPositivo = Math.abs(mov.montoBs);
    const docComision: DocumentoFiscal = {
      id: `doc-com-${mov.id}`,
      flujo: "COMPRA",
      tipoDocumento: "RECIBO_SIN_FACTURA",
      canalOrigen: "PANEL_WEB",
      fechaEmision: mov.fecha,
      nitContraparte: "1020401022",
      razonSocialContraparte: `BANCO ${mov.banco} · COMISIÓN/PORTES`,
      nroFactura: mov.referencia,
      importeTotalBs: montoPositivo,
      importeNoSujetoCfBs: montoPositivo,
      descuentosBs: 0,
      importeBaseCfBs: 0,
      ivaCalculadoBs: 0,
      esDeducibleIue: true,
      modalidadPago: "BANCO_QR",
      centroCostoCodigo: "CC-ADM",
      cuentaPucCodigo: "5.2.01.007",
      glosa: mov.glosaBancaria,
      subidoPor: "Conciliación Bancaria",
      estado: "CONTABILIZADO",
    };

    updateCurrentTenant((prev) => ({
      ...prev,
      documentos: [docComision, ...prev.documentos],
      movimientos: prev.movimientos.map((m) =>
        m.id === mov.id
          ? {
              ...m,
              estadoConciliacion: "CONCILIADO",
              documentoConciliadoId: docComision.id,
              reglaMatch: "Imputado a 5.2.01.007 Comisiones Bancarias",
            }
          : m
      ),
    }));
    notify("Comisión bancaria contabilizada y conciliada.");
  };

  const handleImportarCsv = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const nuevos = parseExtractoCsvBoliviano(
      text,
      "BCP",
      "701-5048291-3-12",
      "1.1.02.001"
    );
    if (nuevos.length > 0) {
      updateCurrentTenant((prev) => ({
        ...prev,
        movimientos: [...nuevos, ...prev.movimientos],
      }));
      notify(`${nuevos.length} líneas importadas al extracto.`);
    } else {
      notify("Formato CSV sin filas válidas (usa Fecha, Glosa, Referencia, Monto).");
    }
    e.target.value = "";
  };

  const handleExportarRcv = async () => {
    setExportandoRcv(true);
    try {
      const res = await fetch("/api/export-rcv", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          empresa: { ...empresa, tcGerencialReal: current.tcReal },
          documentos: current.documentos,
        }),
      });
      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `RCV_Compras_SIAT_${empresa.nit}.xlsx`;
      a.click();
      window.URL.revokeObjectURL(url);
      notify(`Archivo RCV_Compras_SIAT_${empresa.nit}.xlsx exportado.`);
    } finally {
      setExportandoRcv(false);
    }
  };

  const handleCrearAsientoManual = (params: {
    cuentaDebe: string;
    cuentaHaber: string;
    montoBs: number;
    glosa: string;
  }) => {
    const cDebe = bundleBase.cuentasPuc.find(
      (c) => c.codigo === params.cuentaDebe
    );
    const cHaber = bundleBase.cuentasPuc.find(
      (c) => c.codigo === params.cuentaHaber
    );
    if (!cDebe || !cHaber) return;

    const nuevo: ComprobanteContable = {
      id: `man-${Date.now()}`,
      numeroCorrelativo: `CT-202611-M${current.comprobantesManuales.length + 1}`,
      tipo: "TRASPASO",
      fecha: new Date().toISOString().slice(0, 10),
      glosa: params.glosa,
      origen: "MANUAL_CONTADOR",
      estado: "APROBADO",
      lineas: [
        {
          cuentaCodigo: cDebe.codigo,
          cuentaNombre: cDebe.nombre,
          debeBs: params.montoBs,
          haberBs: 0,
        },
        {
          cuentaCodigo: cHaber.codigo,
          cuentaNombre: cHaber.nombre,
          debeBs: 0,
          haberBs: params.montoBs,
        },
      ],
    };

    updateCurrentTenant((prev) => ({
      ...prev,
      comprobantesManuales: [nuevo, ...prev.comprobantesManuales],
    }));
    notify("Comprobante manual asentado en el Libro Diario.");
  };

  return (
    <>
      <AppShell
        empresas={initialWorkspaces.map((w) => w.empresa)}
        empresaActiva={empresa}
        onCambiarEmpresa={(id) => {
          setActiveEmpresaId(id);
          setInspectedDoc(null);
          setUltimaExtraccion(null);
        }}
        activeModule={activeModule}
        onSelectModule={setActiveModule}
        monedaVista={monedaVista}
        onChangeMoneda={setMonedaVista}
        tcReal={current.tcReal}
        onChangeTcReal={(tc) =>
          updateCurrentTenant((prev) => ({ ...prev, tcReal: tc }))
        }
        pendientesConciliar={pendientesConciliar}
        observadosSin={observadosSin}
        exportandoRcv={exportandoRcv}
        onExportarRcv={handleExportarRcv}
      >
        <AnimatePresence mode="wait">
          <motion.div
            key={`${activeEmpresaId}-${activeModule}`}
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.14, ease: "easeOut" }}
          >
            {activeModule === "CAJA_IMPUESTOS" && (
              <OverviewTreasuryView
                empresa={empresa}
                cajaDisponibleHoyBs={cajaDisponibleHoyBs}
                cuentasPorCobrarBs={cuentasPorCobrarBs}
                impuestosMes={impuestosMes}
                documentos={current.documentos}
                centrosCosto={bundleBase.centrosCosto}
                monedaVista={monedaVista}
                tcReal={current.tcReal}
                onInspectDocumento={setInspectedDoc}
                onIrACaptura={() => setActiveModule("WHATSAPP_IA")}
              />
            )}

            {activeModule === "WHATSAPP_IA" && (
              <InboxCaptureView
                nitEmpresa={empresa.nit}
                procesandoIA={procesandoIA}
                ultimaExtraccion={ultimaExtraccion}
                modalidadPago={modalidadPagoNueva}
                onChangeModalidadPago={setModalidadPagoNueva}
                onSubirArchivo={handleSubirArchivo}
                onProbarXmlSiat={handleProbarXmlSiat}
                onSimularPreset={handleSimularPreset}
                onConfirmarExtraccion={handleConfirmarExtraccion}
                onDescartarExtraccion={() => setUltimaExtraccion(null)}
              />
            )}

            {activeModule === "CONCILIACION_QR" && (
              <ReconciliationView
                movimientos={current.movimientos}
                conciliando={conciliando}
                monedaVista={monedaVista}
                tcReal={current.tcReal}
                onEjecutarConciliacion={handleEjecutarConciliacion}
                onAprobarSugerido={handleAprobarSugerido}
                onCrearGastoBancario={handleCrearGastoBancario}
                onImportarCsv={handleImportarCsv}
              />
            )}

            {activeModule === "CONTABILIDAD_PUC" && (
              <AccountingPucView
                cuentasPuc={bundleBase.cuentasPuc}
                comprobantes={comprobantes}
                sumasYSaldos={sumasYSaldos}
                monedaVista={monedaVista}
                tcReal={current.tcReal}
                onCrearAsientoManual={handleCrearAsientoManual}
              />
            )}
          </motion.div>
        </AnimatePresence>
      </AppShell>

      {/* Inspector Lateral de Respaldos R2 y Asientos PUC */}
      <DocumentInspectorDrawer
        documento={inspectedDoc}
        comprobante={inspectedComprobante}
        monedaVista={monedaVista}
        tcReal={current.tcReal}
        onClose={() => setInspectedDoc(null)}
      />

      {/* Toast Operativo Sutil */}
      <AnimatePresence>
        {toastMsg && (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            transition={{ duration: 0.15 }}
            className="fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-md border border-sidebar bg-sidebar px-3.5 py-2.5 text-xs font-medium text-on-dark shadow-lg"
          >
            <CheckCircle2
              className="h-3.5 w-3.5 shrink-0 text-brand-accent"
              strokeWidth={2}
            />
            <span>{toastMsg}</span>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
