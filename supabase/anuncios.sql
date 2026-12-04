-- Anuncios (Google Ads y Meta) para la sección Anuncios de Núcleo.
-- Se rellena con la función «anuncios» (datos de Windsor.ai). Solo lectura: no cambia ni paga anuncios.
-- Pendiente del sí de Luis: NO ejecutar sin él.

create table if not exists public.cos_anuncios (
  plataforma   text not null check (plataforma in ('google', 'meta')),
  campana_id   text not null,
  fecha        date not null,
  cuenta_id    text not null,
  negocio      text,               -- armamuebles · mudanzas360 · obralocal · null (cuenta general)
  campana      text not null,
  estado       text,               -- ENABLED / PAUSED / REMOVED (Google) · ACTIVE / PAUSED / DELETED (Meta)
  gasto        numeric(10,2) not null default 0,
  clics        integer not null default 0,
  impresiones  integer not null default 0,
  contactos    numeric(10,2) not null default 0,
  actualizado  timestamptz not null default now(),
  primary key (plataforma, campana_id, fecha)
);

create table if not exists public.cos_anuncios_cuentas (
  plataforma   text not null,
  cuenta_id    text not null,
  negocio      text,
  nombre       text not null,
  ultima_sync  timestamptz,
  ultimo_error text,
  primary key (plataforma, cuenta_id)
);

alter table public.cos_anuncios enable row level security;
alter table public.cos_anuncios_cuentas enable row level security;
create policy "Dueño lee" on public.cos_anuncios for select using (es_dueno_finanzas());
create policy "Dueño lee" on public.cos_anuncios_cuentas for select using (es_dueno_finanzas());
-- Escribe solo la función (service role), nadie más.
