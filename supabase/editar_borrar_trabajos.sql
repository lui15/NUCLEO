-- Editar y borrar trabajos desde Núcleo (4-12-2026). APLICADA con el sí de Luis (migración editar_borrar_trabajos).
-- 1) corregir_trabajo: horas, equipo y cobro de un trabajo ya cerrado (o en revisión).
-- 2) borrar_trabajo: elimina un trabajo; si estaba finalizado, resta a cada uno lo que ganó. Todo queda en audit_log.
-- · En revisión: corrige duración y cobro y lo aprueba (aprobar_trabajo).
-- · Finalizado: recalcula lo ganado de cada uno y ajusta su saldo con la diferencia
--   (persona nueva: el trigger le suma; quitada: se le resta; cambiada: la diferencia).
create or replace function public.corregir_trabajo(
  p_job uuid, p_unit text, p_value numeric, p_participants jsonb, p_total_cost numeric, p_note text default null)
returns jsonb
language plpgsql
security definer
set search_path to 'public'
as $function$
declare
  v_me uuid := auth.uid();
  j public.jobs;
  e jsonb;
  v_emp uuid;
  v_hours numeric;
  v_rate numeric;
  v_amount numeric;
  v_old numeric;
  v_ids uuid[] := '{}';
  r record;
  v_total numeric := 0;
  v_antes jsonb;
begin
  if not public.is_staff() then
    raise exception 'Solo la oficina (administrador o secretaría) puede corregir trabajos.' using errcode = '42501';
  end if;
  select * into j from public.jobs where id = p_job for update;
  if not found then raise exception 'Trabajo no encontrado.' using errcode = 'P0002'; end if;
  if j.status not in ('pendiente_revision', 'finalizado') then
    raise exception 'Este trabajo aún no está cerrado: usa «Cerrar trabajo».' using errcode = '22023';
  end if;
  if p_unit not in ('horas', 'dias') then raise exception 'Indica si el trabajo fue por horas o por días.' using errcode = '22023'; end if;
  if p_value is null or p_value <= 0 or p_value > 10000 then raise exception 'Indica cuántas horas o días duró el trabajo.' using errcode = '22023'; end if;
  if p_total_cost is null or p_total_cost < 0 or p_total_cost > 1000000 then raise exception 'Indica cuánto se cobró al cliente.' using errcode = '22023'; end if;
  if p_participants is null or jsonb_typeof(p_participants) <> 'array' or jsonb_array_length(p_participants) = 0 then
    raise exception 'El trabajo necesita al menos un participante.' using errcode = '22023';
  end if;

  perform set_config('tramo.job_flow', 'on', true);

  if j.status = 'pendiente_revision' then
    update public.jobs set duration_unit = p_unit, duration_value = round(p_value, 2), closed_price = round(p_total_cost, 2),
           close_note = coalesce(nullif(btrim(coalesce(p_note, '')), ''), close_note)
     where id = p_job;
    return public.aprobar_trabajo(p_job, p_participants, p_total_cost);
  end if;

  select coalesce(jsonb_agg(jsonb_build_object('employee_id', employee_id, 'hours_or_days', hours_or_days, 'amount_earned', amount_earned)), '[]')
    into v_antes from public.job_participants where job_id = p_job;

  update public.jobs set duration_unit = p_unit, duration_value = round(p_value, 2), total_cost = round(p_total_cost, 2), closed_price = round(p_total_cost, 2)
   where id = p_job returning * into j;

  for e in select * from jsonb_array_elements(p_participants) loop
    v_emp := nullif(e ->> 'employee_id', '')::uuid;
    if v_emp is null or v_emp = any(v_ids) then continue; end if;
    if not exists (select 1 from public.profiles where id = v_emp and role in ('encargado', 'ayudante') and deleted_at is null) then
      raise exception 'Uno de los participantes no es un encargado o ayudante.' using errcode = '22023';
    end if;
    v_hours := nullif(e ->> 'hours_or_days', '')::numeric;
    if v_hours is null or v_hours <= 0 or v_hours > j.duration_value then
      raise exception 'Las horas o días de cada participante deben ser mayores que 0 y no superar %.', j.duration_value using errcode = '22023';
    end if;
    select * into r from public.pay_rule(v_emp, coalesce(j.completion_date, j.job_date), j.duration_unit);
    v_rate := null;
    if r.is_fixed then v_amount := 0;
    elsif r.auto_rate is not null then v_amount := round(v_hours * r.auto_rate, 2);
    else
      v_rate := nullif(e ->> 'day_rate', '')::numeric;
      if v_rate is null or v_rate <= 0 then
        raise exception 'Falta el precio por % de %.', case when j.duration_unit = 'dias' then 'día' else 'hora' end,
          (select full_name from public.profiles where id = v_emp) using errcode = '22023';
      end if;
      v_amount := round(v_hours * v_rate, 2);
    end if;

    select amount_earned into v_old from public.job_participants where job_id = p_job and employee_id = v_emp;
    if found then
      update public.job_participants set hours_or_days = round(v_hours, 2), amount_earned = v_amount, day_rate = round(v_rate, 2),
             full_time = (v_hours = j.duration_value)
       where job_id = p_job and employee_id = v_emp;
      if coalesce(v_amount, 0) <> coalesce(v_old, 0) then
        update public.profiles set accumulated_balance = accumulated_balance + (coalesce(v_amount, 0) - coalesce(v_old, 0))
         where id = v_emp and payment_method = 'acumulativo';
        perform public.notify(v_emp, 'job_completed', 'Trabajo corregido',
          public.job_summary(j) || ' · ahora: ' || public.fmt_eur(v_amount),
          jsonb_build_object('job_id', p_job, 'amount', v_amount, 'route', '/employee/finanzas'),
          'job_corrected:' || p_job || ':' || v_emp || ':' || extract(epoch from now())::bigint);
      end if;
    else
      insert into public.job_participants (job_id, employee_id, hours_or_days, amount_earned, day_rate, full_time)
      values (p_job, v_emp, round(v_hours, 2), v_amount, round(v_rate, 2), v_hours = j.duration_value);
    end if;
    v_ids := v_ids || v_emp;
    v_total := v_total + v_amount;
  end loop;

  for r in select employee_id, amount_earned from public.job_participants where job_id = p_job and not (employee_id = any(v_ids)) loop
    update public.profiles set accumulated_balance = accumulated_balance - coalesce(r.amount_earned, 0)
     where id = r.employee_id and payment_method = 'acumulativo';
  end loop;
  delete from public.job_participants where job_id = p_job and not (employee_id = any(v_ids));

  insert into public.audit_log (actor_id, action, entity, entity_id, details)
  values (v_me, 'job_corrected', 'jobs', p_job::text,
          jsonb_build_object('antes', v_antes, 'total_cost', j.total_cost, 'duration_unit', p_unit, 'duration_value', p_value,
            'despues', (select jsonb_agg(jsonb_build_object('employee_id', employee_id, 'hours_or_days', hours_or_days, 'amount_earned', amount_earned))
                          from public.job_participants where job_id = p_job), 'note', p_note));

  return jsonb_build_object('job', to_jsonb(j), 'total_pagado', v_total);
end;
$function$;

revoke all on function public.corregir_trabajo(uuid,text,numeric,jsonb,numeric,text) from public, anon;
grant execute on function public.corregir_trabajo(uuid,text,numeric,jsonb,numeric,text) to authenticated;

-- 2) Borrar un trabajo (cualquier estado). Solo oficina.
create or replace function public.borrar_trabajo(p_job uuid, p_reason text default null)
returns jsonb
language plpgsql
security definer
set search_path to 'public'
as $function$
declare
  j public.jobs;
  v_parts jsonb;
  v_restado numeric := 0;
  r record;
begin
  if not public.is_staff() then
    raise exception 'Solo la oficina (administrador o secretaría) puede borrar trabajos.' using errcode = '42501';
  end if;
  select * into j from public.jobs where id = p_job for update;
  if not found then raise exception 'Trabajo no encontrado.' using errcode = 'P0002'; end if;

  select coalesce(jsonb_agg(jsonb_build_object('employee_id', employee_id, 'hours_or_days', hours_or_days, 'day_rate', day_rate, 'amount_earned', amount_earned)), '[]')
    into v_parts from public.job_participants where job_id = p_job;

  -- Si estaba finalizado, lo ganado ya se sumó al saldo de los acumulativos: se deshace.
  if j.status = 'finalizado' then
    for r in select jp.employee_id, coalesce(jp.amount_earned, 0) amt from public.job_participants jp
              join public.profiles p on p.id = jp.employee_id
             where jp.job_id = p_job and p.payment_method = 'acumulativo' and coalesce(jp.amount_earned, 0) > 0 loop
      update public.profiles set accumulated_balance = accumulated_balance - r.amt where id = r.employee_id;
      v_restado := v_restado + r.amt;
    end loop;
  end if;

  insert into public.audit_log (actor_id, action, entity, entity_id, details)
  values (auth.uid(), 'job_deleted_office', 'jobs', p_job::text,
          jsonb_build_object('job', to_jsonb(j), 'participants', v_parts, 'saldo_restado', v_restado, 'reason', nullif(btrim(coalesce(p_reason, '')), '')));

  perform set_config('tramo.job_flow', 'on', true);
  delete from public.jobs where id = p_job;
  return jsonb_build_object('borrado', true, 'saldo_restado', v_restado);
end;
$function$;

revoke all on function public.borrar_trabajo(uuid,text) from public, anon;
grant execute on function public.borrar_trabajo(uuid,text) to authenticated;
