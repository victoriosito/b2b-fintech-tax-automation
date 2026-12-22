-- ============================================================================
-- FinShield AI LTDA. · LÍNEA 01: IA PARA FINANZAS Y CONTABILIDAD (BOLIVIA)
-- Esquema Multi-Tenant PostgreSQL (Supabase) + RLS + PUC Boliviano + Partida Doble
-- ============================================================================

create extension if not exists "pgcrypto";

-- 1. EMPRESAS (Tenants)
create table if not exists public.empresas (
  id uuid primary key default gen_random_uuid(),
  nit varchar(20) not null unique,
  razon_social text not null,
  ciudad text not null default 'Santa Cruz',
  plan_tier text not null default 'PYME_LITE' check (plan_tier in ('PYME_LITE', 'PRO_360', 'CORP_ULTRA')),
  tc_oficial numeric(10,4) not null default 6.9600,
  tc_gerencial_real numeric(10,4) not null default 13.0000,
  cupo_docs_mensual integer not null default 600,
  activo boolean not null default true,
  created_at timestamptz not null default now()
);

-- 2. VINCULACIÓN DE USUARIOS WEB Y WHATSAPP (1 solo número bot compartido para PyMEs)
create table if not exists public.usuarios_empresa (
  id uuid primary key default gen_random_uuid(),
  empresa_id uuid not null references public.empresas(id) on delete cascade,
  user_id uuid references auth.users(id) on delete set null,
  nombre text not null,
  email text,
  celular_whatsapp varchar(25), -- Ej: +59170012345 (identifica el tenant en el webhook)
  rol text not null default 'OPERATIVO' check (rol in ('GERENCIA', 'CONTADOR', 'TESORERIA', 'OPERATIVO')),
  activo boolean not null default true,
  created_at timestamptz not null default now(),
  unique (empresa_id, celular_whatsapp)
);

create index if not exists idx_usuarios_celular on public.usuarios_empresa(celular_whatsapp);

-- 3. CENTROS DE COSTO
create table if not exists public.centros_costo (
  id uuid primary key default gen_random_uuid(),
  empresa_id uuid not null references public.empresas(id) on delete cascade,
  codigo varchar(20) not null,
  nombre text not null,
  presupuesto_mensual_bs numeric(14,2) default 0,
  unique (empresa_id, codigo)
);

-- 4. PLAN ÚNICO DE CUENTAS (PUC BOLIVIANO)
create table if not exists public.cuentas_puc (
  id uuid primary key default gen_random_uuid(),
  empresa_id uuid not null references public.empresas(id) on delete cascade,
  codigo varchar(20) not null,
  nombre text not null,
  tipo text not null check (tipo in ('ACTIVO', 'PASIVO', 'PATRIMONIO', 'INGRESO', 'COSTO', 'GASTO')),
  es_imputable boolean not null default true,
  created_at timestamptz not null default now(),
  unique (empresa_id, codigo)
);

-- 5. DOCUMENTOS FISCALES Y NO FISCALES (Compras SIAT, Recibos Internos, Ventas)
create table if not exists public.documentos (
  id uuid primary key default gen_random_uuid(),
  empresa_id uuid not null references public.empresas(id) on delete cascade,
  flujo text not null check (flujo in ('COMPRA', 'VENTA')),
  tipo_documento text not null check (tipo_documento in ('FACTURA_SIAT', 'FACTURA_COMBUSTIBLE_70', 'SERVICIO_BASICO_TASAS', 'RECIBO_SIN_FACTURA')),
  canal_origen text not null default 'WHATSAPP' check (canal_origen in ('WHATSAPP', 'EMAIL', 'PANEL_WEB', 'XML_SIAT')),
  fecha_emision date not null,
  nit_contraparte varchar(25) not null,
  razon_social_contraparte text not null,
  nit_comprador_detectado varchar(25),
  nro_factura varchar(30),
  cuf text,
  codigo_autorizacion text,
  codigo_control varchar(30),
  importe_total_bs numeric(14,2) not null check (importe_total_bs >= 0),
  importe_ice_iehd_tasas numeric(14,2) not null default 0,
  descuentos_bonificaciones numeric(14,2) not null default 0,
  importe_base_cf_bs numeric(14,2) not null default 0,
  iva_calculado_bs numeric(14,2) not null default 0,
  es_deducible_iue boolean not null default true,
  modalidad_pago text not null default 'BANCO_QR' check (modalidad_pago in ('BANCO_QR', 'CAJA_CHICA', 'POR_PAGAR', 'POR_COBRAR')),
  centro_costo_id uuid references public.centros_costo(id),
  cuenta_gasto_ingreso_id uuid references public.cuentas_puc(id),
  archivo_r2_url text,
  subido_por_nombre text,
  observacion_auditoria text,
  estado text not null default 'CONTABILIZADO' check (estado in ('OBSERVADO_NIT', 'PENDIENTE', 'CONTABILIZADO', 'ANULADO_SIN')),
  created_at timestamptz not null default now()
);

-- Evita facturas duplicadas dentro de la misma empresa
create unique index if not exists idx_doc_unico_cuf
  on public.documentos(empresa_id, cuf)
  where cuf is not null and cuf <> '';

-- 6. MOVIMIENTOS BANCARIOS Y MEMORIA DE PAGADORES QR (Terceros)
create table if not exists public.movimientos_bancarios (
  id uuid primary key default gen_random_uuid(),
  empresa_id uuid not null references public.empresas(id) on delete cascade,
  banco text not null, -- Ej: BCP, BNB, MERCANTIL, BISA, UNION, demo_bank
  nro_cuenta varchar(40) not null,
  cuenta_puc_banco_id uuid references public.cuentas_puc(id),
  fecha date not null,
  glosa_bancaria text not null,
  referencia varchar(60),
  monto_bs numeric(14,2) not null, -- Positivo (+) abono / Negativo (-) débito
  es_qr_simple boolean not null default false,
  remitente_detectado text,
  estado_conciliacion text not null default 'PENDIENTE' check (estado_conciliacion in ('PENDIENTE', 'SUGERIDO_IA', 'CONCILIADO')),
  documento_conciliado_id uuid references public.documentos(id) on delete set null,
  regla_match text,
  created_at timestamptz not null default now()
);

create table if not exists public.alias_pagadores_qr (
  id uuid primary key default gen_random_uuid(),
  empresa_id uuid not null references public.empresas(id) on delete cascade,
  patron_glosa_remitente text not null, -- Ej: "CARLOS MAMANI"
  nit_asociado varchar(25) not null,    -- Ej: "3849201014" (Ferretería El Sol SRL)
  razon_social_asociada text not null,
  veces_confirmado integer not null default 1,
  unique (empresa_id, patron_glosa_remitente)
);

-- 7. COMPROBANTES CONTABLES Y LÍNEAS DE ASIENTO (Partida Doble Estricta)
create table if not exists public.comprobantes (
  id uuid primary key default gen_random_uuid(),
  empresa_id uuid not null references public.empresas(id) on delete cascade,
  numero_correlativo varchar(25) not null, -- Ej: CE-202611-0014
  tipo text not null check (tipo in ('INGRESO', 'EGRESO', 'TRASPASO')),
  fecha date not null,
  glosa text not null,
  tc_oficial numeric(10,4) not null default 6.9600,
  tc_gerencial_real numeric(10,4) not null default 13.0000,
  origen text not null default 'AUTOMATICO_IA' check (origen in ('AUTOMATICO_IA', 'CONCILIACION_BANCARIA', 'MANUAL_CONTADOR')),
  documento_id uuid references public.documentos(id) on delete set null,
  estado text not null default 'APROBADO' check (estado in ('BORRADOR', 'APROBADO', 'ANULADO')),
  created_at timestamptz not null default now(),
  unique (empresa_id, numero_correlativo)
);

create table if not exists public.asientos_lineas (
  id uuid primary key default gen_random_uuid(),
  comprobante_id uuid not null references public.comprobantes(id) on delete cascade,
  empresa_id uuid not null references public.empresas(id) on delete cascade,
  cuenta_puc_id uuid not null references public.cuentas_puc(id),
  centro_costo_id uuid references public.centros_costo(id),
  glosa_linea text,
  debe_bs numeric(14,2) not null default 0 check (debe_bs >= 0),
  haber_bs numeric(14,2) not null default 0 check (haber_bs >= 0),
  check (not (debe_bs > 0 and haber_bs > 0))
);

-- Función determinística que valida Debe = Haber al aprobar un comprobante
create or replace function public.fn_validar_partida_doble()
returns trigger language plpgsql as $$
declare
  v_debe numeric(14,2);
  v_haber numeric(14,2);
begin
  if new.estado = 'APROBADO' then
    select coalesce(round(sum(debe_bs), 2), 0), coalesce(round(sum(haber_bs), 2), 0)
      into v_debe, v_haber
      from public.asientos_lineas
     where comprobante_id = new.id;

    if v_debe <= 0 or v_debe <> v_haber then
      raise exception 'Descuadre contable bloqueado: Debe (Bs %) <> Haber (Bs %)', v_debe, v_haber;
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_validar_partida_doble on public.comprobantes;
create trigger trg_validar_partida_doble
  after update of estado on public.comprobantes
  for each row execute function public.fn_validar_partida_doble();

-- ============================================================================
-- 8. FUNCIÓN DE ONBOARDING RÁPIDO: CLONA PUC BOLIVIANO EN 1 SEGUNDO POR PYME
-- ============================================================================
create or replace function public.seed_empresa_puc_bolivia(p_empresa_id uuid)
returns void language plpgsql as $$
begin
  insert into public.centros_costo (empresa_id, codigo, nombre, presupuesto_mensual_bs) values
    (p_empresa_id, 'CC-ADM', 'Administración Central', 18000),
    (p_empresa_id, 'CC-COM', 'Comercial y Ventas', 25000),
    (p_empresa_id, 'CC-LOG', 'Logística y Distribución', 22000),
    (p_empresa_id, 'CC-OPE', 'Operaciones y Campo', 30000)
  on conflict do nothing;

  insert into public.cuentas_puc (empresa_id, codigo, nombre, tipo, es_imputable) values
    (p_empresa_id, '1.1.01.001', 'Caja Moneda Nacional', 'ACTIVO', true),
    (p_empresa_id, '1.1.01.002', 'Caja Chica y Fondos a Rendir', 'ACTIVO', true),
    (p_empresa_id, '1.1.02.001', 'Banco de Crédito BCP M/N', 'ACTIVO', true),
    (p_empresa_id, '1.1.02.002', 'Banco Nacional de Bolivia (BNB) M/N', 'ACTIVO', true),
    (p_empresa_id, '1.1.03.001', 'Cuentas por Cobrar Clientes', 'ACTIVO', true),
    (p_empresa_id, '1.1.04.001', 'Crédito Fiscal IVA (13%)', 'ACTIVO', true),
    (p_empresa_id, '1.1.05.001', 'Inventario de Mercaderías', 'ACTIVO', true),
    (p_empresa_id, '2.1.01.001', 'Cuentas por Pagar Proveedores', 'PASIVO', true),
    (p_empresa_id, '2.1.02.001', 'Débito Fiscal IVA (13%)', 'PASIVO', true),
    (p_empresa_id, '2.1.02.002', 'Impuesto a las Transacciones por Pagar (3%)', 'PASIVO', true),
    (p_empresa_id, '3.1.01.001', 'Capital Social Pagado', 'PATRIMONIO', true),
    (p_empresa_id, '4.1.01.001', 'Ingresos por Ventas y Servicios', 'INGRESO', true),
    (p_empresa_id, '5.1.01.001', 'Costo de Mercadería Vendida / Insumos', 'COSTO', true),
    (p_empresa_id, '5.2.01.001', 'Servicios Básicos (Energía, Agua, Internet)', 'GASTO', true),
    (p_empresa_id, '5.2.01.002', 'Combustibles y Lubricantes (Base 70% IVA)', 'GASTO', true),
    (p_empresa_id, '5.2.01.003', 'Transporte, Peajes y Viáticos', 'GASTO', true),
    (p_empresa_id, '5.2.01.004', 'Mantenimiento, Ferretería y Suministros', 'GASTO', true),
    (p_empresa_id, '5.2.01.005', 'Honorarios y Servicios Profesionales', 'GASTO', true),
    (p_empresa_id, '5.2.01.006', 'Impuesto a las Transacciones (IT 3%)', 'GASTO', true),
    (p_empresa_id, '5.2.01.007', 'Comisiones Bancarias e ITF', 'GASTO', true),
    (p_empresa_id, '5.2.02.001', 'Gastos Sin Factura (No Deducibles IUE)', 'GASTO', true)
  on conflict do nothing;
end;
$$;

-- ============================================================================
-- 9. ROW LEVEL SECURITY (AISLAMIENTO MULTI-TENANT ESTRICTO)
-- ============================================================================
alter table public.empresas enable row level security;
alter table public.usuarios_empresa enable row level security;
alter table public.centros_costo enable row level security;
alter table public.cuentas_puc enable row level security;
alter table public.documentos enable row level security;
alter table public.movimientos_bancarios enable row level security;
alter table public.alias_pagadores_qr enable row level security;
alter table public.comprobantes enable row level security;
alter table public.asientos_lineas enable row level security;

create policy "Aislamiento por empresa en documentos" on public.documentos
  for all using (
    empresa_id in (select ue.empresa_id from public.usuarios_empresa ue where ue.user_id = auth.uid() and ue.activo = true)
  );

create policy "Aislamiento por empresa en movimientos_bancarios" on public.movimientos_bancarios
  for all using (
    empresa_id in (select ue.empresa_id from public.usuarios_empresa ue where ue.user_id = auth.uid() and ue.activo = true)
  );

create policy "Aislamiento por empresa en comprobantes" on public.comprobantes
  for all using (
    empresa_id in (select ue.empresa_id from public.usuarios_empresa ue where ue.user_id = auth.uid() and ue.activo = true)
  );

create policy "Aislamiento por empresa en asientos_lineas" on public.asientos_lineas
  for all using (
    empresa_id in (select ue.empresa_id from public.usuarios_empresa ue where ue.user_id = auth.uid() and ue.activo = true)
  );
