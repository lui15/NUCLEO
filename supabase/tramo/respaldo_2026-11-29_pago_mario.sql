-- Respaldo del 29/11/2026, antes de borrar el pago de 10 € de Mario Pichardo
-- (mudanza de Chiara, 08/11/2026) y poner su saldo a 0 €.
-- Para restaurarlo, ejecuta este archivo en el SQL Editor de Supabase.
begin;
select set_config('tramo.job_flow', 'on', true);

insert into public.job_participants
  (id, job_id, employee_id, hours_or_days, amount_earned, created_at, day_rate, full_time)
values
  ('d0920fb3-303c-4d2a-8d8e-4e7f8595066c', '29399830-354b-4614-b67c-27f1260d4aba',
   'c3fe89fd-151b-4ab2-afb2-b90f3a0bd5c6', 1.00, 10.00, '2026-11-12 09:52:17.883223+00', null, true);

-- El trigger de alta suma 10 € al saldo; se deja exactamente como estaba (150 €).
update public.profiles set accumulated_balance = 150.00
 where id = 'c3fe89fd-151b-4ab2-afb2-b90f3a0bd5c6';
commit;
