"use client";

import React from "react";
import {
  AlertTriangle,
  CheckCircle2,
  FileCode,
  Fuel,
  Receipt,
  Upload,
  Zap,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { EmptyState, Skeleton } from "@/components/ui/feedback";
import { ModalidadPago, ResultadoExtraccionIA } from "@/types/finanzas";
import { cn } from "@/lib/utils";

interface InboxCaptureProps {
  nitEmpresa: string;
  procesandoIA: boolean;
  ultimaExtraccion: ResultadoExtraccionIA | null;
  modalidadPago: ModalidadPago;
  onChangeModalidadPago: (m: ModalidadPago) => void;
  onSubirArchivo: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onProbarXmlSiat: () => void;
  onSimularPreset: (
    preset: "GASOLINA_70" | "LUZ_TASAS" | "RECIBO_CALLE" | "NIT_ERRONEO"
  ) => void;
  onConfirmarExtraccion: () => void;
  onDescartarExtraccion: () => void;
}

export function InboxCaptureView({
  nitEmpresa,
  procesandoIA,
  ultimaExtraccion,
  modalidadPago,
  onChangeModalidadPago,
  onSubirArchivo,
  onProbarXmlSiat,
  onSimularPreset,
  onConfirmarExtraccion,
  onDescartarExtraccion,
}: InboxCaptureProps) {
  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      {/* Panel Izquierdo: Ingesta de Archivos y Casos Operativos */}
      <div className="space-y-5 lg:col-span-6">
        <div className="rounded-md border border-default bg-surface p-5">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-ink">
              Captura Documental (SIAT XML · PDF · WhatsApp)
            </h2>
            <Badge variant="neutral">NIT Destino {nitEmpresa}</Badge>
          </div>
          <p className="mt-1 text-xs leading-relaxed text-ink-secondary">
            El pipeline evalúa primero el esquema XML oficial del SIN a costo cero; para fotografías o PDFs ejecuta extracción estructurada con validación determinística de tasas y Ley 317.
          </p>

          <label className="mt-4 flex cursor-pointer flex-col items-center justify-center rounded-md border border-dashed border-strong bg-canvas px-5 py-8 text-center transition-colors hover:border-brand-accent hover:bg-brand-accent-subtle/40">
            <Upload
              className="mb-2.5 h-5 w-5 text-ink-secondary"
              strokeWidth={1.75}
            />
            <span className="text-xs font-semibold text-ink">
              {procesandoIA
                ? "Extrayendo estructura fiscal..."
                : "Seleccionar o arrastrar XML SIAT, PDF o fotografía"}
            </span>
            <span className="mt-1 text-[11px] text-ink-muted">
              Formatos admitidos: .xml, .pdf, .jpg, .png
            </span>
            <input
              type="file"
              accept=".xml,.pdf,image/*"
              disabled={procesandoIA}
              onChange={onSubirArchivo}
              className="hidden"
            />
          </label>

          {/* Escenarios Reales de Validación Contable */}
          <div className="mt-5 border-t border-subtle pt-4">
            <span className="block text-[11px] font-medium uppercase tracking-wider text-ink-muted mb-2.5">
              Simulación rápida de recepción por WhatsApp / Correo
            </span>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <button
                type="button"
                onClick={onProbarXmlSiat}
                className="flex items-start gap-2.5 rounded-sm border border-subtle bg-canvas p-3 text-left transition-colors hover:border-default hover:bg-subtle/60"
              >
                <FileCode
                  className="mt-0.5 h-4 w-4 shrink-0 text-brand-accent"
                  strokeWidth={1.75}
                />
                <div>
                  <div className="text-xs font-medium text-ink">
                    Factura XML SIAT
                  </div>
                  <div className="text-[11px] text-ink-muted">
                    Hipermaxi S.A. · Lectura directa XML
                  </div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => onSimularPreset("GASOLINA_70")}
                className="flex items-start gap-2.5 rounded-sm border border-subtle bg-canvas p-3 text-left transition-colors hover:border-default hover:bg-subtle/60"
              >
                <Fuel
                  className="mt-0.5 h-4 w-4 shrink-0 text-ink-secondary"
                  strokeWidth={1.75}
                />
                <div>
                  <div className="text-xs font-medium text-ink">
                    Combustible (Ley 317)
                  </div>
                  <div className="text-[11px] text-ink-muted">
                    Aplica base 70% Crédito Fiscal IVA
                  </div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => onSimularPreset("LUZ_TASAS")}
                className="flex items-start gap-2.5 rounded-sm border border-subtle bg-canvas p-3 text-left transition-colors hover:border-default hover:bg-subtle/60"
              >
                <Zap
                  className="mt-0.5 h-4 w-4 shrink-0 text-ink-secondary"
                  strokeWidth={1.75}
                />
                <div>
                  <div className="text-xs font-medium text-ink">
                    Servicio Básico (CRE)
                  </div>
                  <div className="text-[11px] text-ink-muted">
                    Descuenta tasas de aseo y alumbrado
                  </div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => onSimularPreset("NIT_ERRONEO")}
                className="flex items-start gap-2.5 rounded-sm border border-status-error-bd bg-status-error-bg/40 p-3 text-left transition-colors hover:bg-status-error-bg"
              >
                <AlertTriangle
                  className="mt-0.5 h-4 w-4 shrink-0 text-status-error-fg"
                  strokeWidth={1.75}
                />
                <div>
                  <div className="text-xs font-medium text-ink">
                    Factura con NIT Erróneo
                  </div>
                  <div className="text-[11px] text-status-error-fg">
                    Bloqueo preventivo de Crédito Fiscal
                  </div>
                </div>
              </button>
            </div>

            <button
              type="button"
              onClick={() => onSimularPreset("RECIBO_CALLE")}
              className="mt-2 flex w-full items-center justify-between rounded-sm border border-subtle bg-canvas px-3 py-2 text-left text-xs text-ink-secondary transition-colors hover:border-default hover:text-ink"
            >
              <span className="flex items-center gap-2">
                <Receipt className="h-3.5 w-3.5 text-ink-muted" strokeWidth={1.75} />
                <span>Simular recibo manual de caja chica sin factura (No deducible IUE)</span>
              </span>
              <span className="font-mono text-[11px] text-ink-muted num">Bs 95,00</span>
            </button>
          </div>
        </div>
      </div>

      {/* Panel Derecho: Revisión Estructurada y Confirmación Contable */}
      <div className="lg:col-span-6">
        {procesandoIA ? (
          <div className="space-y-4 rounded-md border border-default bg-surface p-5">
            <Skeleton className="h-4 w-48" />
            <Skeleton className="h-24 w-full" />
            <Skeleton className="h-20 w-full" />
            <Skeleton className="h-9 w-full" />
          </div>
        ) : !ultimaExtraccion ? (
          <EmptyState
            className="h-full min-h-[360px]"
            title="Bandeja lista para validación"
            description="Carga un archivo XML/PDF/imagen o ejecuta uno de los escenarios de prueba para inspeccionar la liquidación impositiva antes de generar el comprobante PUC."
          />
        ) : (
          <div className="rounded-md border border-default bg-surface p-5 space-y-4">
            <div className="flex items-start justify-between gap-2 border-b border-subtle pb-3">
              <div>
                <div className="flex items-center gap-2">
                  <Badge variant="accent">{ultimaExtraccion.metodoExtraccion}</Badge>
                  <span className="font-mono text-[11px] text-ink-muted num">
                    {ultimaExtraccion.fechaEmision}
                  </span>
                </div>
                <h3 className="mt-1.5 text-sm font-semibold text-ink">
                  {ultimaExtraccion.razonSocialEmisor}
                </h3>
                <p className="font-mono text-[11px] text-ink-muted num">
                  NIT Emisor: {ultimaExtraccion.nitEmisor} · Factura #
                  {ultimaExtraccion.nroFactura}
                </p>
              </div>
              <Button variant="ghost" size="xs" onClick={onDescartarExtraccion}>
                Limpiar
              </Button>
            </div>

            {ultimaExtraccion.alertaAuditoria && (
              <div className="rounded-sm border border-status-pending-bd bg-status-pending-bg p-3 text-xs text-status-pending-fg">
                {ultimaExtraccion.alertaAuditoria}
              </div>
            )}

            {/* Desglose Numérico Determinístico */}
            <div className="grid grid-cols-3 divide-x divide-subtle rounded-sm border border-subtle bg-canvas text-xs num">
              <div className="p-3">
                <span className="block text-[11px] text-ink-muted">Importe Total</span>
                <span className="mt-0.5 block font-mono text-sm font-semibold text-ink">
                  Bs {ultimaExtraccion.importeTotalBs.toFixed(2)}
                </span>
              </div>
              <div className="p-3">
                <span className="block text-[11px] text-ink-muted">Base Crédito Fiscal</span>
                <span className="mt-0.5 block font-mono text-sm font-semibold text-ink">
                  Bs {ultimaExtraccion.importeBaseCfBs.toFixed(2)}
                </span>
              </div>
              <div className="p-3">
                <span className="block text-[11px] text-ink-muted">IVA 13% Computable</span>
                <span className="mt-0.5 block font-mono text-sm font-semibold text-status-reconciled-fg">
                  Bs {ultimaExtraccion.ivaCalculadoBs.toFixed(2)}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="rounded-sm border border-subtle bg-subtle/40 px-3 py-2">
                <span className="text-[11px] text-ink-muted">Imputación PUC sugerida</span>
                <p className="font-mono font-medium text-ink num">
                  {ultimaExtraccion.cuentaPucSugerida}
                </p>
              </div>
              <div className="rounded-sm border border-subtle bg-subtle/40 px-3 py-2">
                <span className="text-[11px] text-ink-muted">Centro de Costo</span>
                <p className="font-mono font-medium text-ink">
                  {ultimaExtraccion.centroCostoSugerido}
                </p>
              </div>
            </div>

            {/* Selector de Contrapartida Financiera */}
            <div className="space-y-1.5 pt-1">
              <span className="block text-xs font-medium text-ink-secondary">
                Medio de desembolso (contrapartida al Haber)
              </span>
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    ["BANCO_QR", "Banco / QR"],
                    ["CAJA_CHICA", "Caja Chica"],
                    ["POR_PAGAR", "Por Pagar"],
                  ] as const
                ).map(([val, label]) => (
                  <button
                    key={val}
                    type="button"
                    onClick={() => onChangeModalidadPago(val)}
                    className={cn(
                      "rounded-sm border px-3 py-2 text-xs font-medium transition-colors",
                      modalidadPago === val
                        ? "border-brand-ink bg-brand-ink text-on-dark"
                        : "border-default bg-surface text-ink-secondary hover:bg-subtle hover:text-ink"
                    )}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <Button
              variant="accent"
              size="lg"
              onClick={onConfirmarExtraccion}
              className="w-full"
            >
              <CheckCircle2 className="h-4 w-4" strokeWidth={1.75} />
              <span>Contabilizar Documento y Generar Asiento PUC</span>
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
