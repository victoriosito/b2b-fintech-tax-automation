"use client";

import React, { useState } from "react";
import { motion } from "framer-motion";
import {
  BookOpen,
  Check,
  ChevronsUpDown,
  Download,
  FileCheck2,
  LayoutGrid,
  Menu,
  QrCode,
  ShieldCheck,
} from "lucide-react";
import { FinShieldLogo, FinShieldMark } from "@/components/brand/FinShieldBrand";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Dialog, DialogTitle, SheetContent } from "@/components/ui/dialog";
import { Empresa } from "@/types/finanzas";
import { cn } from "@/lib/utils";

export type ActiveModule =
  | "CAJA_IMPUESTOS"
  | "WHATSAPP_IA"
  | "CONCILIACION_QR"
  | "CONTABILIDAD_PUC";

interface AppShellProps {
  empresas: Empresa[];
  empresaActiva: Empresa;
  onCambiarEmpresa: (empresaId: string) => void;
  activeModule: ActiveModule;
  onSelectModule: (mod: ActiveModule) => void;
  monedaVista: "BS_OFICIAL" | "USD_REAL";
  onChangeMoneda: (m: "BS_OFICIAL" | "USD_REAL") => void;
  tcReal: number;
  onChangeTcReal: (tc: number) => void;
  pendientesConciliar: number;
  observadosSin: number;
  exportandoRcv: boolean;
  onExportarRcv: () => void;
  children: React.ReactNode;
}

const NAV_ITEMS: {
  id: ActiveModule;
  label: string;
  shortDesc: string;
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
}[] = [
  {
    id: "CAJA_IMPUESTOS",
    label: "Tesorería & Escudo SIN",
    shortDesc: "Posición bimonetaria e IVA/IT",
    icon: LayoutGrid,
  },
  {
    id: "WHATSAPP_IA",
    label: "Bandeja SIAT & WhatsApp",
    shortDesc: "Extracción XML / Gemini Vision",
    icon: FileCheck2,
  },
  {
    id: "CONCILIACION_QR",
    label: "Conciliación & QR Simple",
    shortDesc: "Cruce bancario y memoria terceros",
    icon: QrCode,
  },
  {
    id: "CONTABILIDAD_PUC",
    label: "Libro Diario & PUC",
    shortDesc: "Partida doble y Sumas y Saldos",
    icon: BookOpen,
  },
];

export function AppShell({
  empresas,
  empresaActiva,
  onCambiarEmpresa,
  activeModule,
  onSelectModule,
  monedaVista,
  onChangeMoneda,
  tcReal,
  onChangeTcReal,
  pendientesConciliar,
  observadosSin,
  exportandoRcv,
  onExportarRcv,
  children,
}: AppShellProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const currentNav =
    NAV_ITEMS.find((n) => n.id === activeModule) ?? NAV_ITEMS[0];

  const renderSidebarBody = (onNavigateDone?: () => void) => (
    <div className="flex h-full flex-col justify-between bg-sidebar text-on-dark select-none">
      <div className="space-y-5 p-4">
        {/* Identidad Corporativa Oficial FinShield */}
        <div className="flex items-center justify-between px-1.5 pt-1">
          <FinShieldLogo className="h-5 w-auto text-on-dark" />
          <span className="rounded-sm border border-sidebar bg-sidebar-hover px-1.5 py-0.5 font-mono text-[10px] font-medium text-on-dark-muted">
            FIN-01
          </span>
        </div>

        {/* Selector de Contexto Multi-Empresa (Aislamiento RLS por empresa_id) */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              className="flex w-full items-center justify-between gap-2 rounded-md border border-sidebar bg-sidebar-hover/70 px-3 py-2.5 text-left transition-colors hover:bg-sidebar-hover focus:outline-none focus:ring-2 focus:ring-brand-accent"
            >
              <div className="min-w-0">
                <div className="truncate text-xs font-semibold text-on-dark">
                  {empresaActiva.razonSocial}
                </div>
                <div className="mt-0.5 flex items-center gap-1.5 font-mono text-[11px] text-on-dark-muted num">
                  <span>NIT {empresaActiva.nit}</span>
                  <span>·</span>
                  <span>
                    {empresaActiva.planTier === "PYME_LITE" ? "PyME" : "Pro 360"}
                  </span>
                </div>
              </div>
              <ChevronsUpDown
                className="h-3.5 w-3.5 shrink-0 text-on-dark-muted"
                strokeWidth={1.75}
              />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" className="w-72">
            <DropdownMenuLabel>
              Contexto Multi-Tenant (empresa_id)
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            {empresas.map((emp) => {
              const selected = emp.id === empresaActiva.id;
              return (
                <DropdownMenuItem
                  key={emp.id}
                  onClick={() => {
                    onCambiarEmpresa(emp.id);
                    onNavigateDone?.();
                  }}
                  className="flex items-start justify-between py-2"
                >
                  <div className="min-w-0 pr-2">
                    <div className="truncate text-xs font-medium text-ink">
                      {emp.razonSocial}
                    </div>
                    <div className="font-mono text-[11px] text-ink-muted num">
                      NIT {emp.nit} · {emp.ciudad}
                    </div>
                  </div>
                  {selected && (
                    <Check
                      className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand-accent"
                      strokeWidth={2}
                    />
                  )}
                </DropdownMenuItem>
              );
            })}
          </DropdownMenuContent>
        </DropdownMenu>

        {/* Navegación Operativa */}
        <div className="space-y-1">
          <div className="px-2 pb-1 text-[10px] font-medium uppercase tracking-wider text-on-dark-muted">
            Operación Financiera
          </div>
          <nav className="space-y-0.5" aria-label="Módulos principales">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activeModule === item.id;
              const counter =
                item.id === "CONCILIACION_QR"
                  ? pendientesConciliar
                  : item.id === "CAJA_IMPUESTOS" && observadosSin > 0
                  ? observadosSin
                  : 0;

              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    onSelectModule(item.id);
                    onNavigateDone?.();
                  }}
                  className={cn(
                    "group relative flex w-full items-center justify-between rounded-sm px-2.5 py-2 text-left text-xs font-medium transition-colors",
                    isActive
                      ? "text-on-dark"
                      : "text-on-dark-muted hover:bg-sidebar-hover/50 hover:text-on-dark"
                  )}
                >
                  {isActive && (
                    <motion.span
                      layoutId="finshield-active-sidebar-pill"
                      transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                      className="absolute inset-0 rounded-sm bg-sidebar-hover border border-sidebar"
                    />
                  )}
                  <span className="relative z-10 flex items-center gap-2.5 truncate">
                    <Icon
                      className={cn(
                        "h-4 w-4 shrink-0 transition-colors",
                        isActive ? "text-on-dark" : "text-on-dark-muted group-hover:text-on-dark"
                      )}
                      strokeWidth={1.75}
                    />
                    <span className="truncate">{item.label}</span>
                  </span>
                  {counter > 0 && (
                    <span
                      className={cn(
                        "relative z-10 ml-2 rounded-sm px-1.5 py-0.5 font-mono text-[10px] font-semibold num",
                        item.id === "CAJA_IMPUESTOS"
                          ? "bg-status-error-bg text-status-error-fg"
                          : "bg-sidebar border border-sidebar text-on-dark"
                      )}
                    >
                      {counter}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>
      </div>

      {/* Pie Institucional y Estado de Aislamiento */}
      <div className="border-t border-sidebar p-4">
        <div className="flex items-center justify-between text-[11px] text-on-dark-muted">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-3.5 w-3.5 text-on-dark-muted" strokeWidth={1.75} />
            <span>RLS · Partida Doble</span>
          </div>
          <span className="font-mono text-[10px] num">
            Venc. día {empresaActiva.ultimoDigitoNitVencimientoDia}
          </span>
        </div>
        <div className="mt-3 flex items-center gap-2 border-t border-sidebar pt-3 text-[11px] text-on-dark-muted">
          <FinShieldMark className="h-3.5 w-3.5 text-on-dark-muted" />
          <span className="truncate">FinShield AI LTDA.</span>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-canvas text-ink">
      {/* Sidebar Fijo en Escritorio */}
      <aside className="hidden w-64 shrink-0 border-r border-sidebar lg:block">
        <div className="sticky top-0 h-screen">{renderSidebarBody()}</div>
      </aside>

      {/* Drawer de Navegación en Resoluciones Intermedias / Móvil */}
      <Dialog open={mobileOpen} onOpenChange={setMobileOpen}>
        <SheetContent side="left" className="w-72 border-sidebar bg-sidebar p-0">
          <DialogTitle className="sr-only">Menú de navegación FinShield</DialogTitle>
          {renderSidebarBody(() => setMobileOpen(false))}
        </SheetContent>
      </Dialog>

      {/* Columna Principal de Trabajo */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Command Bar (56px, borde de 1px, sin sombras infladas) */}
        <header className="sticky top-0 z-30 flex min-h-14 flex-wrap items-center justify-between gap-3 border-b border-subtle bg-surface/95 px-4 py-2 backdrop-blur-sm sm:px-6">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Abrir navegación"
              className=" inline-flex h-8 w-8 items-center justify-center rounded-sm border border-default bg-surface text-ink lg:hidden"
            >
              <Menu className="h-4 w-4" strokeWidth={1.75} />
            </button>
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-xs">
                <span className="hidden font-medium text-ink-muted sm:inline">
                  {empresaActiva.razonSocial}
                </span>
                <span className="hidden text-ink-muted sm:inline">/</span>
                <h1 className="truncate font-semibold text-ink">
                  {currentNav.label}
                </h1>
              </div>
              <p className="hidden text-[11px] text-ink-muted sm:block">
                {currentNav.shortDesc}
              </p>
            </div>
          </div>

          {/* Controles Financieros Globales: Switch Multitasa + Exportación RCV */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center rounded-sm border border-default bg-subtle p-0.5">
              <button
                type="button"
                onClick={() => onChangeMoneda("BS_OFICIAL")}
                className={cn(
                  "rounded-[4px] px-2.5 py-1 text-[11px] font-medium transition-colors num",
                  monedaVista === "BS_OFICIAL"
                    ? "bg-surface text-ink border border-subtle"
                    : "text-ink-secondary hover:text-ink"
                )}
              >
                Bs (6,96)
              </button>
              <button
                type="button"
                onClick={() => onChangeMoneda("USD_REAL")}
                className={cn(
                  "rounded-[4px] px-2.5 py-1 text-[11px] font-medium transition-colors num",
                  monedaVista === "USD_REAL"
                    ? "bg-surface text-brand-accent border border-subtle font-semibold"
                    : "text-ink-secondary hover:text-ink"
                )}
              >
                USD Efectivo
              </button>
              <div className="ml-1 flex items-center gap-1 border-l border-default pl-2 pr-1.5 text-[11px]">
                <span className="text-ink-muted">TC</span>
                <input
                  type="number"
                  step="0.1"
                  min="1"
                  aria-label="Tipo de cambio efectivo"
                  value={tcReal}
                  onChange={(e) =>
                    onChangeTcReal(Math.max(1, Number(e.target.value) || 13))
                  }
                  className="w-12 rounded-[4px] border border-default bg-surface px-1.5 py-0.5 text-right font-mono text-[11px] font-semibold text-ink num focus:border-brand-accent focus:outline-none"
                />
              </div>
            </div>

            <Button
              variant="primary"
              size="sm"
              onClick={onExportarRcv}
              disabled={exportandoRcv}
            >
              <Download className="h-3.5 w-3.5" strokeWidth={1.75} />
              <span>{exportandoRcv ? "Exportando..." : "Exportar RCV (.xlsx)"}</span>
            </Button>
          </div>
        </header>

        {/* Lienzo Operativo */}
        <main className="mx-auto w-full max-w-[1400px] flex-1 px-4 py-6 sm:px-6">
          {children}
        </main>
      </div>
    </div>
  );
}
