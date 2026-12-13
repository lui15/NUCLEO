-- ============================================================
-- SIN APLICAR (11-12-2026). Préstamos: sentido y fecha en fin_deudas.
-- Lo prepara Desarrollo; solo se aplica con el «sí» de Luis.
--
-- Para qué:
--   · sentido: 'me_deben' (yo presto) o 'debo' (me prestan). Hoy la app ya funciona sin
--     esta columna: los préstamos «Me prestan» se guardan con un id que empieza por «debo-».
--   · fecha: el día en que se prestó. Hoy la app lo saca de la salida del dinero apuntada
--     con el mismo deuda_id o, si no hay, del momento en que se creó (va en el id).
-- La app detecta sola si las columnas existen y, si existen, las rellena al crear un préstamo.
-- No cambia ningún importe ni ningún saldo.
-- ============================================================
alter table public.fin_deudas
  add column if not exists sentido text not null default 'me_deben',
  add column if not exists fecha date;

alter table public.fin_deudas drop constraint if exists fin_deudas_sentido_check;
alter table public.fin_deudas add constraint fin_deudas_sentido_check check (sentido in ('me_deben', 'debo'));

-- Los que ya se crearon como «Me prestan» antes de la columna
update public.fin_deudas set sentido = 'debo' where id like 'debo-%' and sentido <> 'debo';

-- Fecha de los que ya existen: la primera salida de dinero apuntada con su deuda_id (si la hay)
update public.fin_deudas d set fecha = x.f
  from (select deuda_id, min(fecha) f from public.fin_movs where deuda_id is not null and ((tipo = 'extra' and sub <> 'Traspaso') or (tipo = 'ahorro' and sub = 'Retiro')) group by deuda_id) x
  where x.deuda_id = d.id and d.fecha is null;
