"use client";

import React, { useState } from "react";
import { Plus, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  ComprobanteContable,
  CuentaPUC,
  FilaSumasYSaldos,
} from "@/types/finanzas";
import { round2 } from "@/lib/accounting-engine";
import { cn, formatMoney } from "@/lib/utils";

interface AccountingPucProps {
  cuentasPuc: CuentaPUC[];
  comprobantes: ComprobanteContable[];
  sumasYSaldos: FilaSumasYSaldos[];
  monedaVista: "BS_OFICIAL" | "USD_REAL";
  tcReal: number;
  onCrearAsientoManual: (params: {
    cuentaDebe: string;
    cuentaHaber: string;
    montoBs: number;
    glosa: string;
  }) => void;
}

export function AccountingPucView({
  cuentasPuc,
  comprobantes,
  sumasYSaldos,
  monedaVista,
  tcReal,
  onCrearAsientoManual,
}: AccountingPucProps) {
  const [subVista, setSubVista] = useState<"SUMAS_SALDOS" | "LIBRO_DIARIO">(
    "SUMAS_SALDOS"
  );
  const [modalOpen, setModalOpen] = useState(false);
  const [cuentaDebe, setCuentaDebe] = useState("5.2.01.005");
  const [cuentaHaber, setCuentaHaber] = useState("1.1.02.001");
  const [montoBs, setMontoBs] = useState("");
  const [glosa, setGlosa] = useState("");

  const fmt = (val: number) => formatMoney(val, monedaVista, tcReal);

  const totalDebe = round2(sumasYSaldos.reduce((acc, f) => acc + f.sumaDebeBs, 0));
  const totalHaber = round2(
    sumasYSaldos.reduce((acc, f) => acc + f.sumaHaberBs, 0)
  );
  const totalDeudor = round2(
    sumasYSaldos.reduce((acc, f) => acc + f.saldoDeudorBs, 0)
  );
  const totalAcreedor = round2(
    sumasYSaldos.reduce((acc, f) => acc + f.saldoAcreedorBs, 0)
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const numMonto = round2(Number(montoBs));
    if (!glosa.trim() || numMonto <= 0 || cuentaDebe === cuentaHaber) return;
    onCrearAsientoManual({
      cuentaDebe,
      cuentaHaber,
      montoBs: numMonto,
      glosa: glosa.trim(),
    });
    setGlosa("");
    setMontoBs("");
    setModalOpen(false);
  };

  return (
    <div className="space-y-5">
      {/* Barra Superior Contable */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-md border border-default bg-surface px-5 py-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1 rounded-sm bg-subtle p-0.5">
            <button
              type="button"
              onClick={() => setSubVista("SUMAS_SALDOS")}
              className={cn(
                "rounded-[4px] px-3 py-1.5 text-xs font-medium transition-colors",
                subVista === "SUMAS_SALDOS"
                  ? "bg-surface text-ink border border-subtle"
                  : "text-ink-secondary hover:text-ink"
              )}
            >
              Balance de Sumas y Saldos
            </button>
            <button
              type="button"
              onClick={() => setSubVista("LIBRO_DIARIO")}
              className={cn(
                "rounded-[4px] px-3 py-1.5 text-xs font-medium transition-colors num",
                subVista === "LIBRO_DIARIO"
                  ? "bg-surface text-ink border border-subtle"
                  : "text-ink-secondary hover:text-ink"
              )}
            >
              Libro Diario ({comprobantes.length})
            </button>
          </div>

          <Badge variant="reconciled">
            <ShieldCheck className="h-3 w-3" strokeWidth={1.75} />
            <span>Partida doble cuadrada: {fmt(totalDebe)}</span>
          </Badge>
        </div>

        {/* Modal Radix Accesible para Nuevo Comprobante Manual */}
        <Dialog open={modalOpen} onOpenChange={setModalOpen}>
          <DialogTrigger asChild>
            <Button variant="primary" size="sm">
              <Plus className="h-3.5 w-3.5" strokeWidth={1.75} />
              <span>Nuevo Asiento Manual</span>
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Registrar Comprobante de Traspaso / Ajuste</DialogTitle>
              <DialogDescription>
                Asiento contable directo sobre el Plan Único de Cuentas (depreciaciones, devengados o ajustes de cierre).
              </DialogDescription>
            </DialogHeader>

            <form onSubmit={handleSubmit} className="mt-4 space-y-4 text-xs">
              <div className="space-y-1.5">
                <label className="font-medium text-ink">Cuenta al Debe</label>
                <select
                  value={cuentaDebe}
                  onChange={(e) => setCuentaDebe(e.target.value)}
                  className="h-9 w-full rounded-sm border border-default bg-surface px-2.5 font-mono text-xs text-ink focus:border-brand-accent focus:outline-none"
                >
                  {cuentasPuc.map((c) => (
                    <option key={c.codigo} value={c.codigo}>
                      {c.codigo} · {c.nombre}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="font-medium text-ink">Cuenta al Haber</label>
                <select
                  value={cuentaHaber}
                  onChange={(e) => setCuentaHaber(e.target.value)}
                  className="h-9 w-full rounded-sm border border-default bg-surface px-2.5 font-mono text-xs text-ink focus:border-brand-accent focus:outline-none"
                >
                  {cuentasPuc.map((c) => (
                    <option key={c.codigo} value={c.codigo}>
                      {c.codigo} · {c.nombre}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <label className="font-medium text-ink">Importe en Bs</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0.01"
                    required
                    value={montoBs}
                    onChange={(e) => setMontoBs(e.target.value)}
                    placeholder="0.00"
                    className="h-9 w-full rounded-sm border border-default bg-surface px-3 font-mono text-xs text-ink num focus:border-brand-accent focus:outline-none"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="font-medium text-ink">Validación</label>
                  <div className="flex h-9 items-center rounded-sm border border-subtle bg-subtle/60 px-3 font-mono text-[11px] text-ink-secondary num">
                    {cuentaDebe === cuentaHaber
                      ? "Elige cuentas distintas"
                      : `Debe = Haber (Bs ${Number(montoBs || 0).toFixed(2)})`}
                  </div>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="font-medium text-ink">Glosa del comprobante</label>
                <input
                  type="text"
                  required
                  value={glosa}
                  onChange={(e) => setGlosa(e.target.value)}
                  placeholder="Ej. Provisión honorarios auditoría mensual"
                  className="h-9 w-full rounded-sm border border-default bg-surface px-3 text-xs text-ink focus:border-brand-accent focus:outline-none"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => setModalOpen(false)}
                >
                  Cancelar
                </Button>
                <Button
                  type="submit"
                  variant="accent"
                  size="sm"
                  disabled={cuentaDebe === cuentaHaber}
                >
                  Contabilizar Asiento
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {/* Sub-vista A: Balance de Sumas y Saldos */}
      {subVista === "SUMAS_SALDOS" ? (
        <div className="overflow-hidden rounded-md border border-default bg-surface">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-subtle bg-subtle/70 text-[11px] font-medium text-ink-secondary">
                <tr>
                  <th className="px-4 py-2.5">Código PUC</th>
                  <th className="px-4 py-2.5">Cuenta Contable</th>
                  <th className="px-4 py-2.5">Naturaleza</th>
                  <th className="px-4 py-2.5 text-right">Suma Debe</th>
                  <th className="px-4 py-2.5 text-right">Suma Haber</th>
                  <th className="px-4 py-2.5 text-right">Saldo Deudor</th>
                  <th className="px-4 py-2.5 text-right">Saldo Acreedor</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-subtle num">
                {sumasYSaldos.map((f) => (
                  <tr key={f.codigo} className="hover:bg-subtle/50">
                    <td className="px-4 py-2 font-mono text-[11px] text-ink-muted">
                      {f.codigo}
                    </td>
                    <td className="px-4 py-2 font-medium text-ink">{f.nombre}</td>
                    <td className="px-4 py-2">
                      <Badge variant="neutral">{f.tipo}</Badge>
                    </td>
                    <td className="px-4 py-2 text-right font-mono text-ink-secondary">
                      {fmt(f.sumaDebeBs)}
                    </td>
                    <td className="px-4 py-2 text-right font-mono text-ink-secondary">
                      {fmt(f.sumaHaberBs)}
                    </td>
                    <td className="px-4 py-2 text-right font-mono font-medium text-ink">
                      {f.saldoDeudorBs > 0 ? fmt(f.saldoDeudorBs) : "—"}
                    </td>
                    <td className="px-4 py-2 text-right font-mono font-medium text-status-reconciled-fg">
                      {f.saldoAcreedorBs > 0 ? fmt(f.saldoAcreedorBs) : "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot className="border-t border-strong bg-subtle/60 font-mono text-xs font-semibold text-ink num">
                <tr>
                  <td colSpan={3} className="px-4 py-2.5 font-sans">
                    Totales Generales de Comprobación
                  </td>
                  <td className="px-4 py-2.5 text-right">{fmt(totalDebe)}</td>
                  <td className="px-4 py-2.5 text-right">{fmt(totalHaber)}</td>
                  <td className="px-4 py-2.5 text-right">{fmt(totalDeudor)}</td>
                  <td className="px-4 py-2.5 text-right">{fmt(totalAcreedor)}</td>
                </tr>
              </tfoot>
            </table>
          </div>
        </div>
      ) : (
        /* Sub-vista B: Libro Diario de Comprobantes */
        <div className="space-y-3">
          {comprobantes.map((comp) => (
            <div
              key={comp.id}
              className="overflow-hidden rounded-md border border-default bg-surface"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-subtle bg-subtle/45 px-4 py-2.5 text-xs">
                <div className="flex items-center gap-2.5">
                  <span className="font-mono font-semibold text-brand-accent num">
                    {comp.numeroCorrelativo}
                  </span>
                  <span className="font-medium text-ink">{comp.glosa}</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-[11px] text-ink-muted num">
                    {comp.fecha}
                  </span>
                  <Badge
                    variant={comp.estado === "APROBADO" ? "reconciled" : "pending"}
                  >
                    {comp.estado}
                  </Badge>
                </div>
              </div>
              <table className="w-full text-left text-xs num">
                <tbody className="divide-y divide-subtle">
                  {comp.lineas.map((l, idx) => (
                    <tr key={idx}>
                      <td className="w-28 px-4 py-2 font-mono text-[11px] text-ink-muted">
                        {l.cuentaCodigo}
                      </td>
                      <td className="px-4 py-2 text-ink">{l.cuentaNombre}</td>
                      <td className="w-32 px-4 py-2 text-right font-mono text-ink">
                        {l.debeBs > 0 ? fmt(l.debeBs) : "—"}
                      </td>
                      <td className="w-32 px-4 py-2 text-right font-mono text-ink">
                        {l.haberBs > 0 ? fmt(l.haberBs) : "—"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
