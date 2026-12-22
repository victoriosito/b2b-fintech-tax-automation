"use client";

import React, { useState } from "react";
import {
  AlertCircle,
  ArrowUpRight,
  ChevronRight,
  HelpCircle,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/feedback";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  CentroCosto,
  DocumentoFiscal,
  Empresa,
  ResumenImpuestosMes,
} from "@/types/finanzas";
import { round2 } from "@/lib/accounting-engine";
import { cn, formatMoney } from "@/lib/utils";

interface OverviewProps {
  empresa: Empresa;
  cajaDisponibleHoyBs: number;
  cuentasPorCobrarBs: number;
  impuestosMes: ResumenImpuestosMes;
  documentos: DocumentoFiscal[];
  centrosCosto: CentroCosto[];
  monedaVista: "BS_OFICIAL" | "USD_REAL";
  tcReal: number;
  onInspectDocumento: (doc: DocumentoFiscal) => void;
  onIrACaptura: () => void;
}

type FiltroFlujo = "TODOS" | "COMPRA" | "VENTA" | "OBSERVADOS";

export function OverviewTreasuryView({
  empresa,
  cajaDisponibleHoyBs,
  cuentasPorCobrarBs,
  impuestosMes,
  documentos,
  centrosCosto,
  monedaVista,
  tcReal,
  onInspectDocumento,
  onIrACaptura,
}: OverviewProps) {
  const [filtro, setFiltro] = useState<FiltroFlujo>("TODOS");
  const fmt = (val: number) => formatMoney(val, monedaVista, tcReal);

  const docsFiltrados = documentos.filter((d) => {
    if (filtro === "COMPRA") return d.flujo === "COMPRA";
    if (filtro === "VENTA") return d.flujo === "VENTA";
    if (filtro === "OBSERVADOS")
      return d.estado === "OBSERVADO_NIT" || d.tipoDocumento === "RECIBO_SIN_FACTURA";
    return true;
  });

  const facturasObservadas = documentos.filter(
    (d) => d.estado === "OBSERVADO_NIT"
  );

  return (
    <TooltipProvider delayDuration={150}>
      <div className="space-y-6">
        {/* Tira Estructural de KPIs (Estilo Linear/Stripe: 1px border grid sin sombras pesadas) */}
        <section
          aria-label="Indicadores principales de tesorería"
          className="grid grid-cols-1 divide-y divide-subtle overflow-hidden rounded-md border border-default bg-surface sm:grid-cols-2 sm:divide-x sm:divide-y-0 lg:grid-cols-4"
        >
          <div className="p-4 sm:p-5">
            <span className="text-xs font-medium text-ink-secondary">
              Liquidez Disponible Hoy
            </span>
            <p className="mt-2 font-mono text-2xl font-semibold tracking-tight text-ink num">
              {fmt(cajaDisponibleHoyBs)}
            </p>
            <p className="mt-1.5 font-mono text-[11px] text-ink-muted num">
              BCB: USD{" "}
              {round2(cajaDisponibleHoyBs / empresa.tcOficial).toLocaleString("es-BO")}{" "}
              · Real: USD{" "}
              {round2(cajaDisponibleHoyBs / tcReal).toLocaleString("es-BO")}
            </p>
          </div>

          <div className="p-4 sm:p-5">
            <span className="text-xs font-medium text-ink-secondary">
              Facturación del Periodo
            </span>
            <p className="mt-2 font-mono text-2xl font-semibold tracking-tight text-ink num">
              {fmt(impuestosMes.ventasTotalesBs)}
            </p>
            <p className="mt-1.5 font-mono text-[11px] text-ink-secondary num">
              Por cobrar activo: {fmt(cuentasPorCobrarBs)}
            </p>
          </div>

          <div className="p-4 sm:p-5">
            <span className="text-xs font-medium text-ink-secondary">
              Compras con Crédito Fiscal
            </span>
            <p className="mt-2 font-mono text-2xl font-semibold tracking-tight text-ink num">
              {fmt(impuestosMes.comprasConFacturaBs)}
            </p>
            <p className="mt-1.5 font-mono text-[11px] text-status-pending-fg num">
              No deducible / Obs.: {fmt(impuestosMes.gastosSinFacturaNoDeduciblesBs)}
            </p>
          </div>

          <div className="bg-subtle/45 p-4 sm:p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-ink">
                Provisión SIN (F-200 + F-400)
              </span>
              <Tooltip>
                <TooltipTrigger asChild>
                  <button
                    type="button"
                    aria-label="Detalle cálculo impositivo"
                    className="text-ink-muted hover:text-ink"
                  >
                    <HelpCircle className="h-3.5 w-3.5" strokeWidth={1.75} />
                  </button>
                </TooltipTrigger>
                <TooltipContent>
                  Suma determinística de Saldo IVA neto (13% ventas menos 13% compras válidas) + IT (3% sobre ingresos brutos). Vence el día{" "}
                  {empresa.ultimoDigitoNitVencimientoDia} según último dígito del NIT.
                </TooltipContent>
              </Tooltip>
            </div>
            <p className="mt-2 font-mono text-2xl font-semibold tracking-tight text-brand-accent num">
              {fmt(impuestosMes.totalImpuestosEstimadosMesBs)}
            </p>
            <p className="mt-1.5 font-mono text-[11px] text-ink-secondary num">
              IVA {fmt(impuestosMes.saldoIvaAPagarBs)} + IT{" "}
              {fmt(impuestosMes.itPorPagar3PorcientoBs)}
            </p>
          </div>
        </section>

        {/* Cuerpo Principal: Tabla Escaneable de Documentos + Columna de Control */}
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
          <div className="space-y-4 xl:col-span-8">
            {/* Barra de Liquidación IVA en 1 línea */}
            <div className="flex flex-wrap items-center justify-between gap-4 rounded-md border border-subtle bg-surface px-4 py-3 text-xs">
              <div className="flex flex-wrap items-center gap-5 num">
                <div>
                  <span className="text-ink-muted">Débito IVA (13%): </span>
                  <span className="font-mono font-semibold text-ink">
                    {fmt(impuestosMes.ivaDebitoFiscalBs)}
                  </span>
                </div>
                <div>
                  <span className="text-ink-muted">Crédito IVA Respaldado: </span>
                  <span className="font-mono font-semibold text-status-reconciled-fg">
                    -{fmt(impuestosMes.ivaCreditoFiscalBs)}
                  </span>
                </div>
              </div>
              <span className="font-mono text-[11px] text-ink-muted num">
                Vencimiento NIT: día {empresa.ultimoDigitoNitVencimientoDia}
              </span>
            </div>

            {/* Tabla Operativa de Documentos */}
            <div className="overflow-hidden rounded-md border border-default bg-surface">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-subtle px-4 py-3">
                <div className="flex items-center gap-1 rounded-sm bg-subtle p-0.5">
                  {(
                    [
                      ["TODOS", `Todos (${documentos.length})`],
                      ["COMPRA", "Compras / Gastos"],
                      ["VENTA", "Ventas"],
                      ["OBSERVADOS", "Observados / S/F"],
                    ] as const
                  ).map(([id, label]) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setFiltro(id)}
                      className={cn(
                        "rounded-[4px] px-2.5 py-1 text-[11px] font-medium transition-colors num",
                        filtro === id
                          ? "bg-surface text-ink border border-subtle"
                          : "text-ink-secondary hover:text-ink"
                      )}
                    >
                      {label}
                    </button>
                  ))}
                </div>
                <span className="text-[11px] text-ink-muted">
                  Clic en una fila para auditar respaldo R2 y asiento
                </span>
              </div>

              {docsFiltrados.length === 0 ? (
                <EmptyState
                  className="border-0 rounded-none"
                  title="Sin documentos en este filtro"
                  description="No existen comprobantes registrados con el criterio seleccionado para esta empresa."
                />
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-subtle bg-subtle/70 text-[11px] font-medium text-ink-secondary">
                      <tr>
                        <th className="py-2.5 pl-4 pr-2.5">Fecha · Folio</th>
                        <th className="px-2.5 py-2.5">Razón Social / Glosa</th>
                        <th className="px-2.5 py-2.5 text-right">Importe</th>
                        <th className="px-2.5 py-2.5 text-right">IVA 13% · Base</th>
                        <th className="px-2.5 py-2.5 text-right">Estado</th>
                        <th className="w-7 py-2.5 pl-1 pr-3" />
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-subtle num">
                      {docsFiltrados.map((doc) => (
                        <tr
                          key={doc.id}
                          onClick={() => onInspectDocumento(doc)}
                          className="group cursor-pointer transition-colors hover:bg-subtle/55"
                        >
                          <td className="whitespace-nowrap py-2.5 pl-4 pr-2.5">
                            <div className="font-mono text-xs text-ink">
                              {doc.fechaEmision}
                            </div>
                            <div className="font-mono text-[11px] text-ink-muted">
                              #{doc.nroFactura} · {doc.canalOrigen}
                            </div>
                          </td>
                          <td className="max-w-[190px] px-2.5 py-2.5">
                            <div className="truncate font-medium text-ink">
                              {doc.razonSocialContraparte}
                            </div>
                            <div className="truncate text-[11px] text-ink-muted">
                              {doc.glosa}
                            </div>
                          </td>
                          <td className="whitespace-nowrap px-2.5 py-2.5 text-right font-mono font-medium text-ink">
                            {fmt(doc.importeTotalBs)}
                          </td>
                          <td className="whitespace-nowrap px-2.5 py-2.5 text-right">
                            <div className="font-mono font-medium text-status-reconciled-fg">
                              {doc.estado === "OBSERVADO_NIT"
                                ? fmt(0)
                                : fmt(doc.ivaCalculadoBs)}
                            </div>
                            <div className="font-mono text-[10px] text-ink-muted">
                              Base {fmt(doc.importeBaseCfBs)}
                            </div>
                          </td>
                          <td className="whitespace-nowrap px-2.5 py-2.5 text-right">
                            {doc.estado === "OBSERVADO_NIT" ? (
                              <Badge variant="error">NIT Observado</Badge>
                            ) : doc.tipoDocumento === "RECIBO_SIN_FACTURA" ? (
                              <Badge variant="pending">Sin Factura</Badge>
                            ) : (
                              <Badge variant="reconciled">Válida SIN</Badge>
                            )}
                          </td>
                          <td className="py-2.5 pl-1 pr-3 text-ink-muted group-hover:text-ink">
                            <ChevronRight className="h-3.5 w-3.5" strokeWidth={1.75} />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>

          {/* Columna Lateral Derecha: Auditoría SIN y Presupuesto por Centro de Costo */}
          <div className="space-y-5 xl:col-span-4">
            <div className="rounded-md border border-default bg-surface p-4">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-semibold text-ink">
                  Observaciones Preventivas SIN
                </h3>
                <Badge variant={facturasObservadas.length > 0 ? "error" : "reconciled"}>
                  {facturasObservadas.length} activas
                </Badge>
              </div>
              {facturasObservadas.length === 0 ? (
                <p className="mt-3 text-xs text-ink-muted leading-relaxed">
                  Todos los documentos fiscales coinciden con el NIT{" "}
                  <span className="font-mono num">{empresa.nit}</span>.
                </p>
              ) : (
                <div className="mt-3 space-y-2.5">
                  {facturasObservadas.map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => onInspectDocumento(f)}
                      className="w-full rounded-sm border border-status-error-bd bg-status-error-bg/60 p-3 text-left text-xs transition-colors hover:bg-status-error-bg"
                    >
                      <div className="flex items-center justify-between font-medium text-ink">
                        <span className="truncate pr-2">
                          {f.razonSocialContraparte}
                        </span>
                        <span className="font-mono text-status-error-fg num">
                          {fmt(f.importeTotalBs)}
                        </span>
                      </div>
                      <p className="mt-1 flex items-start gap-1.5 text-[11px] leading-relaxed text-status-error-fg">
                        <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />
                        <span>{f.observacionAuditoria}</span>
                      </p>
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="rounded-md border border-default bg-surface p-4">
              <div className="flex items-center justify-between mb-3.5">
                <h3 className="text-xs font-semibold text-ink">
                  Ejecución por Centro de Costo
                </h3>
                <button
                  type="button"
                  onClick={onIrACaptura}
                  className="inline-flex items-center gap-1 text-[11px] font-medium text-brand-accent hover:underline"
                >
                  <span>Registrar gasto</span>
                  <ArrowUpRight className="h-3 w-3" strokeWidth={1.75} />
                </button>
              </div>

              <div className="space-y-3.5">
                {centrosCosto.map((cc) => {
                  const ejecutado = round2(
                    documentos
                      .filter(
                        (d) =>
                          d.flujo === "COMPRA" &&
                          d.centroCostoCodigo === cc.codigo
                      )
                      .reduce((acc, d) => acc + d.importeTotalBs, 0)
                  );
                  const pct = Math.min(
                    100,
                    Math.round((ejecutado / cc.presupuestoMensualBs) * 100)
                  );

                  return (
                    <div key={cc.id} className="space-y-1.5 text-xs num">
                      <div className="flex items-center justify-between">
                        <span className="font-medium text-ink-secondary">
                          {cc.nombre}
                        </span>
                        <span className="font-mono text-[11px] text-ink">
                          {fmt(ejecutado)}{" "}
                          <span className="text-ink-muted">
                            / {fmt(cc.presupuestoMensualBs)}
                          </span>
                        </span>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-sm bg-subtle">
                        <div
                          className={cn(
                            "h-full transition-all duration-300",
                            pct > 85 ? "bg-status-pending-fg" : "bg-brand-ink"
                          )}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>
    </TooltipProvider>
  );
}
