-- Personal y control del ordenador (27-12-2026, con el sí de Luis). Ya aplicado. Cuatro tablas nuevas y privadas; no se toca nada de lo que ya existe.
-- Para deshacer: alter publication supabase_realtime drop table public.cos_pc_ordenes; drop table public.cos_pc_ordenes, public.cos_pc_estado, public.cos_descansos, public.cos_actividades;
create table public.cos_actividades (
  id uuid primary key default gen_random_uuid(),
  tipo text not null check (tipo in ('gimnasio','guitarra','uber')),
  inicio timestamptz not null default now(),
  fin timestamptz,
  nota text check (char_length(nota) <= 500),
  datos jsonb not null default '{}'::jsonb check (jsonb_typeof(datos) = 'object'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (fin is null or (fin > inicio and fin <= inicio + interval '24 hours'))
);
create unique index cos_actividades_una_abierta on public.cos_actividades (tipo) where fin is null;
create index cos_actividades_inicio on public.cos_actividades (tipo, inicio desc);

create table public.cos_descansos (
  id uuid primary key default gen_random_uuid(),
  acostado timestamptz not null default now(),
  levantado timestamptz,
  nota text check (char_length(nota) <= 500),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (levantado is null or (levantado > acostado and levantado <= acostado + interval '24 hours'))
);
create unique index cos_descansos_uno_abierto on public.cos_descansos ((true)) where levantado is null;
create index cos_descansos_acostado on public.cos_descansos (acostado desc);

create table public.cos_pc_ordenes (
  id uuid primary key default gen_random_uuid(),
  accion text not null check (accion in ('sonido','parar_sonido','volumen','noche','dia','abrir','alarmas','apagar_alarma','posponer_alarma','comprobar')),
  datos jsonb not null default '{}'::jsonb check (jsonb_typeof(datos) = 'object' and pg_column_size(datos) < 16000),
  estado text not null default 'pendiente' check (estado in ('pendiente','recibida','hecha','fallida','cancelada')),
  motivo text check (char_length(motivo) <= 300),
  created_at timestamptz not null default now(),
  caduca_at timestamptz not null default now() + interval '60 seconds',
  recibida_at timestamptz,
  terminada_at timestamptz,
  check (caduca_at <= created_at + interval '60 seconds')
);
create index cos_pc_ordenes_pendientes on public.cos_pc_ordenes (created_at) where estado = 'pendiente';

create table public.cos_pc_estado (
  id text primary key default 'laptop' check (id = 'laptop'),
  visto_at timestamptz not null default now(),
  estado jsonb not null default '{}'::jsonb check (jsonb_typeof(estado) = 'object')
);

alter table public.cos_actividades enable row level security;
alter table public.cos_descansos enable row level security;
alter table public.cos_pc_ordenes enable row level security;
alter table public.cos_pc_estado enable row level security;
revoke all on public.cos_actividades, public.cos_descansos, public.cos_pc_ordenes, public.cos_pc_estado from anon, public;
grant select, insert, update, delete on public.cos_actividades, public.cos_descansos, public.cos_pc_ordenes, public.cos_pc_estado to authenticated;
create policy "Solo el dueño" on public.cos_actividades for all to authenticated using ((select public.es_dueno_finanzas())) with check ((select public.es_dueno_finanzas()));
create policy "Solo el dueño" on public.cos_descansos for all to authenticated using ((select public.es_dueno_finanzas())) with check ((select public.es_dueno_finanzas()));
create policy "Solo el dueño" on public.cos_pc_ordenes for all to authenticated using ((select public.es_dueno_finanzas())) with check ((select public.es_dueno_finanzas()));
create policy "Solo el dueño" on public.cos_pc_estado for all to authenticated using ((select public.es_dueno_finanzas())) with check ((select public.es_dueno_finanzas()));
create trigger cos_actividades_touch before update on public.cos_actividades for each row execute function public.cos_eventos_touch();
create trigger cos_descansos_touch before update on public.cos_descansos for each row execute function public.cos_eventos_touch();
alter publication supabase_realtime add table public.cos_pc_ordenes;