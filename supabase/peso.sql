-- (27-12, Luis) Su peso de cada dia, con el resto de medidas de la bascula. Solo lo ve el dueno.
create table if not exists public.cos_peso (
  fecha date primary key,
  kg numeric(5,2) not null check (kg between 20 and 400),
  medidas jsonb not null default '{}'::jsonb check (jsonb_typeof(medidas) = 'object'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.cos_peso enable row level security;
revoke all on table public.cos_peso from public, anon;
grant select, insert, update, delete on table public.cos_peso to authenticated;
drop policy if exists "Solo el dueño" on public.cos_peso;
create policy "Solo el dueño" on public.cos_peso for all to authenticated
  using ((select public.es_dueno_finanzas())) with check ((select public.es_dueno_finanzas()));
