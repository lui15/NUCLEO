-- APLICADO el 27-12-2026 con el «sí» de Luis. Caja de la empresa: saldos reales.
-- Añade UNA tabla. No cambia ni borra trabajos, gastos ni movimientos que ya existen.
begin;

create table public.fin_caja (
  id uuid primary key default gen_random_uuid(),
  fecha date not null default ((now() at time zone 'Europe/Madrid')::date),
  clase text not null check (clase in ('recuento', 'cobro', 'gasto', 'pago_tarjeta', 'entrada', 'salida')),
  cuenta text not null default 'Efectivo' check (cuenta in ('Efectivo', 'Santander', 'Imagin', 'BBVA', 'Banco', 'Tarjeta', 'previo')),
  importe numeric(12,2) check (importe >= 0),
  concepto text check (length(concepto) <= 120),
  job_id uuid references public.jobs(id) on delete set null,
  expense_id uuid references public.expenses(id) on delete cascade,
  creado timestamptz not null default now(),
  check ((clase = 'gasto') = (expense_id is not null)),
  check (clase = 'gasto' or importe is not null),
  check (clase in ('gasto', 'recuento') or importe > 0)
);
create unique index fin_caja_un_gasto on public.fin_caja (expense_id) where expense_id is not null;
create index fin_caja_job on public.fin_caja (job_id);

alter table public.fin_caja enable row level security;
revoke all on public.fin_caja from anon;
grant select, insert, update, delete on public.fin_caja to authenticated;
create policy "Solo el dueño" on public.fin_caja for all to authenticated using (es_dueno_finanzas()) with check (es_dueno_finanzas());

-- El punto de partida (recuento y trabajos ya cobrados) se cargó aparte: aquí no se guardan clientes ni importes.
commit;
