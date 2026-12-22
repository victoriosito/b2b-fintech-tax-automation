"use client";

import React, { useState } from "react";
import {
  Check,
  FileSpreadsheet,
  Plus,
  RefreshCw,
  Search,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/feedback";
import { MovimientoBancario } from "@/types/finanzas";
import { cn, formatMoney } from "@/lib/utils";

interface ReconciliationViewProps {
  movimientos: MovimientoBancario[];
  conciliando: boolean;
  monedaVista: "BS_OFICIAL" | "USD_REAL";
  tcReal: number;
  onEjecutarConciliacion: () => void;
  onAprobarSugerido: (movId: string) => void;
  onCrearGastoBancario: (mov: MovimientoBancario) => void;
  onImportarCsv: (e: React.ChangeEvent<HTMLInputElement>) => void;
}

type FiltroEstado = "TODOS" | "PENDIENTES" | "CONCILIADOS";

export function ReconciliationView({
  movimientos,
  conciliando,
  monedaVista,
  tcReal,
  onEjecutarConciliacion,
  onAprobarSugerido,
  onCrearGastoBancario,
  onImportarCsv,
}: ReconciliationViewProps) {
  const [filtro, setFiltro] = useState<FiltroEstado>("TODOS");
  const [busqueda, setBusqueda] = useState("");

  const fmt = (val: number) => formatMoney(val, monedaVista, tcReal);

  const totalConciliados = movimientos.filter(
    (m) => m.estadoConciliacion === "CONCILIADO"
  ).length;
  const totalPendientes = movimientos.length - totalConciliados;

  const filtrados = movimientos.filter((m) => {
    if (filtro === "PENDIENTES" && m.estadoConciliacion === "CONCILIADO")
      return false;
    if (filtro === "CONCILIADOS" && m.estadoConciliacion !== "CONCILIADO")
      return false;
    if (busqueda.trim()) {
      const q = busqueda.toLowerCase();
      return (
        m.glosaBancaria.toLowerCase().includes(q) ||
        m.referencia.toLowerCase().includes(q) ||
        m.banco.toLowerCase().includes(q)
      );
    }
    return true;
  });

  return (
    <div className="space-y-5">
      {/* Cabecera Operativa de Conciliación */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-md border border-default bg-surface px-5 py-4">
        <div className="space-y-0.5">
          <div className="flex items-center gap-2.5">
            <h2 className="text-sm font-semibold text-ink">
              Conciliación de Extractos Bancarios & Cobros QR Simple
            </h2>
            <Badge variant={totalPendientes === 0 ? "reconciled" : "pending"}>
              {totalConciliados}/{movimientos.length} conciliados
            </Badge>
          </div>
          <p className="text-xs text-ink-secondary">
            Cruza importes exactos, ventanas de compensación ACH y memoria histórica de pagadores terceros por QR.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <label className="inline-flex h-8 cursor-pointer items-center gap-2 rounded-sm border border-default bg-surface px-3 text-xs font-medium text-ink transition-colors hover:bg-subtle">
            <FileSpreadsheet className="h-3.5 w-3.5 text-ink-secondary" strokeWidth={1.75} />
            <span>Importar CSV Banco</span>
            <input
              type="file"
              accept=".csv"
              onChange={onImportarCsv}
              className="hidden"
            />
          </label>

          <Button
            variant="accent"
            size="sm"
            onClick={onEjecutarConciliacion}
            disabled={conciliando}
          >
            <RefreshCw
              className={cn("h-3.5 w-3.5", conciliando && "animate-spin")}
              strokeWidth={1.75}
            />
            <span>{conciliando ? "Conciliando..." : "Ejecutar Cruce Automático"}</span>
          </Button>
        </div>
      </div>

      {/* Tabla Escaneable de Movimientos Bancarios */}
      <div className="overflow-hidden rounded-md border border-default bg-surface">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-subtle px-4 py-3">
          <div className="flex items-center gap-1 rounded-sm bg-subtle p-0.5">
            {(
              [
                ["TODOS", `Todos (${movimientos.length})`],
                ["PENDIENTES", `Por revisar (${totalPendientes})`],
                ["CONCILIADOS", `Conciliados (${totalConciliados})`],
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

          <div className="relative w-full sm:w-64">
            <Search
              className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-muted"
              strokeWidth={1.75}
            />
            <input
              type="text"
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              placeholder="Filtrar glosa, banco o ref..."
              className="h-8 w-full rounded-sm border border-default bg-canvas pl-8 pr-3 text-xs text-ink placeholder:text-ink-muted focus:border-brand-accent focus:outline-none"
            />
          </div>
        </div>

        {filtrados.length === 0 ? (
          <EmptyState
            className="border-0 rounded-none"
            title="Sin movimientos pendientes en esta vista"
            description="Todas las partidas bancarias del filtro actual se encuentran conciliadas o no coinciden con la búsqueda."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-subtle bg-subtle/70 text-[11px] font-medium text-ink-secondary">
                <tr>
                  <th className="px-4 py-2.5">Entidad · Fecha</th>
                  <th className="px-4 py-2.5">Glosa Extracto / Canal</th>
                  <th className="px-4 py-2.5 text-right">Importe</th>
                  <th className="px-4 py-2.5">Estado de Cruce</th>
                  <th className="px-4 py-2.5 text-right">Acción</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-subtle num">
                {filtrados.map((m) => (
                  <tr
                    key={m.id}
                    className="transition-colors hover:bg-subtle/50"
                  >
                    <td className="whitespace-nowrap px-4 py-2.5">
                      <div className="flex items-center gap-1.5">
                        <span className="rounded-[4px] border border-default bg-subtle px-1.5 py-0.5 font-mono text-[10px] font-semibold text-ink">
                          {m.banco}
                        </span>
                        <span className="font-mono text-xs text-ink">{m.fecha}</span>
                      </div>
                      <div className="mt-0.5 font-mono text-[11px] text-ink-muted">
                        Ref: {m.referencia}
                      </div>
                    </td>

                    <td className="max-w-md px-4 py-2.5">
                      <div className="flex items-center gap-2">
                        {m.esQrSimple && <Badge variant="accent">QR Simple</Badge>}
                        <span className="truncate font-medium text-ink">
                          {m.glosaBancaria}
                        </span>
                      </div>
                    </td>

                    <td
                      className={cn(
                        "whitespace-nowrap px-4 py-2.5 text-right font-mono font-semibold",
                        m.montoBs > 0 ? "text-status-reconciled-fg" : "text-ink"
                      )}
                    >
                      {m.montoBs > 0 ? "+" : ""}
                      {fmt(m.montoBs)}
                    </td>

                    <td className="px-4 py-2.5">
                      {m.estadoConciliacion === "CONCILIADO" ? (
                        <div className="space-y-0.5">
                          <Badge variant="reconciled">Conciliado</Badge>
                          {m.reglaMatch && (
                            <p className="text-[11px] text-ink-muted">
                              {m.reglaMatch}
                            </p>
                          )}
                        </div>
                      ) : m.estadoConciliacion === "SUGERIDO_IA" ? (
                        <div className="space-y-0.5">
                          <Badge variant="pending">Sugerencia lista</Badge>
                          <p className="text-[11px] text-ink-secondary">
                            {m.reglaMatch}
                          </p>
                        </div>
                      ) : (
                        <Badge variant="neutral">Pendiente de cruce</Badge>
                      )}
                    </td>

                    <td className="whitespace-nowrap px-4 py-2.5 text-right">
                      {m.estadoConciliacion === "SUGERIDO_IA" && (
                        <Button
                          variant="primary"
                          size="xs"
                          onClick={() => onAprobarSugerido(m.id)}
                        >
                          <Check className="h-3 w-3" strokeWidth={2} />
                          <span>Confirmar</span>
                        </Button>
                      )}
                      {m.estadoConciliacion === "PENDIENTE" && m.montoBs < 0 && (
                        <Button
                          variant="secondary"
                          size="xs"
                          onClick={() => onCrearGastoBancario(m)}
                        >
                          <Plus className="h-3 w-3" strokeWidth={1.75} />
                          <span>Imputar Comisión</span>
                        </Button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
