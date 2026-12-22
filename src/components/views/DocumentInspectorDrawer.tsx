"use client";

import React from "react";
import { FileCode2, ShieldAlert, ShieldCheck } from "lucide-react";
import {
  Dialog,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  SheetContent,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { FinShieldMark } from "@/components/brand/FinShieldBrand";
import { ComprobanteContable, DocumentoFiscal } from "@/types/finanzas";
import { formatMoney } from "@/lib/utils";

interface InspectorProps {
  documento: DocumentoFiscal | null;
  comprobante: ComprobanteContable | null;
  monedaVista: "BS_OFICIAL" | "USD_REAL";
  tcReal: number;
  onClose: () => void;
}

export function DocumentInspectorDrawer({
  documento,
  comprobante,
  monedaVista,
  tcReal,
  onClose,
}: InspectorProps) {
  const fmt = (val: number) => formatMoney(val, monedaVista, tcReal);

  return (
    <Dialog open={Boolean(documento)} onOpenChange={(open) => !open && onClose()}>
      <SheetContent side="right" className="overflow-y-auto p-0">
        {documento && (
          <div className="flex h-full flex-col">
            <div className="border-b border-subtle px-6 py-5 pr-12">
              <DialogHeader>
                <div className="flex items-center gap-2">
                  <Badge
                    variant={
                      documento.estado === "OBSERVADO_NIT"
                        ? "error"
                        : documento.tipoDocumento === "RECIBO_SIN_FACTURA"
                        ? "pending"
                        : "reconciled"
                    }
                  >
                    {documento.estado === "OBSERVADO_NIT"
                      ? "Observado NIT"
                      : documento.tipoDocumento === "RECIBO_SIN_FACTURA"
                      ? "Sin Factura Fiscal"
                      : "Válida SIAT"}
                  </Badge>
                  <span className="font-mono text-[11px] text-ink-muted num">
                    #{documento.nroFactura} · {documento.fechaEmision}
                  </span>
                </div>
                <DialogTitle className="pt-1 text-base">
                  {documento.razonSocialContraparte}
                </DialogTitle>
                <DialogDescription className="font-mono text-[11px] num">
                  NIT Contraparte: {documento.nitContraparte} · Origen:{" "}
                  {documento.canalOrigen}
                </DialogDescription>
              </DialogHeader>
            </div>

            <div className="flex-1 space-y-5 p-6 text-xs">
              {documento.observacionAuditoria && (
                <div className="flex items-start gap-2.5 rounded-md border border-status-error-bd bg-status-error-bg p-3 text-status-error-fg">
                  <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={1.75} />
                  <p className="leading-relaxed">{documento.observacionAuditoria}</p>
                </div>
              )}

              {/* Vista Previa Bóveda Fiscal Cloudflare R2 */}
              <div className="rounded-md border border-subtle bg-subtle/60 p-4">
                <div className="flex items-center justify-between text-[11px] text-ink-secondary">
                  <span className="flex items-center gap-1.5 font-medium text-ink">
                    <FileCode2 className="h-3.5 w-3.5 text-ink-muted" strokeWidth={1.75} />
                    Respaldo Digital · Bóveda Fiscal R2 (8 años SIN)
                  </span>
                  <FinShieldMark className="h-3.5 w-3.5 text-ink-muted/60" />
                </div>
                <div className="mt-2.5 space-y-1 rounded-sm border border-subtle bg-surface p-3 font-mono text-[11px] text-ink-secondary num">
                  <div className="truncate">
                    <span className="text-ink-muted">CUF: </span>
                    {documento.cuf || "N/A (Recibo Interno)"}
                  </div>
                  <div>
                    <span className="text-ink-muted">Capturado por: </span>
                    {documento.subidoPor}
                  </div>
                  <div>
                    <span className="text-ink-muted">Glosa operativa: </span>
                    {documento.glosa}
                  </div>
                </div>
              </div>

              {/* Liquidación Tributaria Determinística */}
              <div>
                <h4 className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                  Liquidación Tributaria (SIN Bolivia)
                </h4>
                <div className="divide-y divide-subtle rounded-md border border-subtle bg-surface num">
                  <div className="flex justify-between px-3.5 py-2">
                    <span className="text-ink-secondary">Importe Total Documento</span>
                    <span className="font-mono font-semibold text-ink">
                      {fmt(documento.importeTotalBs)}
                    </span>
                  </div>
                  <div className="flex justify-between px-3.5 py-2">
                    <span className="text-ink-secondary">
                      (-) Tasas Municipales / No Sujeto CF (Ley 317)
                    </span>
                    <span className="font-mono text-ink-secondary">
                      {fmt(documento.importeNoSujetoCfBs)}
                    </span>
                  </div>
                  <div className="flex justify-between px-3.5 py-2">
                    <span className="text-ink-secondary">Importe Base Crédito Fiscal</span>
                    <span className="font-mono font-medium text-ink">
                      {fmt(documento.importeBaseCfBs)}
                    </span>
                  </div>
                  <div className="flex justify-between bg-subtle/40 px-3.5 py-2">
                    <span className="font-medium text-ink">
                      IVA 13% {documento.flujo === "VENTA" ? "Débito" : "Crédito"} Computable
                    </span>
                    <span className="font-mono font-semibold text-status-reconciled-fg">
                      {documento.estado === "OBSERVADO_NIT"
                        ? fmt(0)
                        : fmt(documento.ivaCalculadoBs)}
                    </span>
                  </div>
                </div>
              </div>

              {/* Asiento Contable Generado en Partida Doble */}
              {comprobante && (
                <div>
                  <div className="mb-2 flex items-center justify-between">
                    <h4 className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                      Asiento PUC · {comprobante.numeroCorrelativo}
                    </h4>
                    <span className="inline-flex items-center gap-1 text-[11px] font-medium text-status-reconciled-fg">
                      <ShieldCheck className="h-3.5 w-3.5" strokeWidth={1.75} />
                      Debe = Haber
                    </span>
                  </div>
                  <div className="overflow-hidden rounded-md border border-subtle bg-surface">
                    <table className="w-full text-left text-[11px]">
                      <thead className="border-b border-subtle bg-subtle text-ink-secondary">
                        <tr>
                          <th className="px-3 py-2 font-medium">Cuenta PUC</th>
                          <th className="px-3 py-2 text-right font-medium">Debe</th>
                          <th className="px-3 py-2 text-right font-medium">Haber</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-subtle num">
                        {comprobante.lineas.map((l, idx) => (
                          <tr key={idx}>
                            <td className="px-3 py-2">
                              <div className="font-mono text-[10px] text-ink-muted">
                                {l.cuentaCodigo}
                              </div>
                              <div className="font-medium text-ink">{l.cuentaNombre}</div>
                            </td>
                            <td className="px-3 py-2 text-right font-mono text-ink">
                              {l.debeBs > 0 ? fmt(l.debeBs) : "—"}
                            </td>
                            <td className="px-3 py-2 text-right font-mono text-ink">
                              {l.haberBs > 0 ? fmt(l.haberBs) : "—"}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </SheetContent>
    </Dialog>
  );
}
