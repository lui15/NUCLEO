-- EJECUTAR EN EL SQL EDITOR DE SUPABASE (proyecto Tramo)
-- 1) Arregla la edición de trabajos (precio, dirección, cliente, fecha...)
-- 2) El recordatorio del día antes también llega al administrador
begin;
-- =====================================================================
-- Arreglo: no se podía editar ningún trabajo (precio, dirección, cliente…)
-- "v_changes || 'precio'" hacía que PostgreSQL leyera 'precio' como un
-- array y fallaba con "malformed array literal". Ahora se usa
-- array_append(), que añade el texto tal cual. Nada más cambia.
-- =====================================================================
create or replace function public.notify_job_change()
returns trigger
language plpgsql
security definer
set search_path to 'public'
as $$
declare
  v_changes text[] := '{}';
  v_data jsonb;
begin
  if tg_op = 'INSERT' then
    perform public.notify_roles(
      array['admin'], 'job_created', 'Nuevo trabajo',
      public.job_summary(new),
      jsonb_build_object('job_id', new.id), 'job_created:' || new.id, '/trabajos');
    if new.encargado_id is not null then
      perform public.notify(
        new.encargado_id, 'job_assigned', 'Tienes un trabajo nuevo',
        public.job_summary(new) || ' · eres el encargado.',
        jsonb_build_object('job_id', new.id, 'route', '/employee/trabajos'),
        'job_assigned:' || new.id || ':' || new.encargado_id);
    end if;
    return new;
  end if;

  if tg_op = 'DELETE' then
    perform public.notify_roles(
      array['admin'], 'job_deleted', 'Trabajo eliminado',
      public.job_summary(old) || ' ha sido eliminado.',
      jsonb_build_object('job_id', old.id), 'job_deleted:' || old.id, '/trabajos');
    if old.encargado_id is not null and old.status not in ('finalizado', 'cancelado') then
      perform public.notify(
        old.encargado_id, 'job_deleted', 'Trabajo eliminado',
        public.job_summary(old) || ' ha sido eliminado.',
        jsonb_build_object('job_id', old.id, 'route', '/employee/trabajos'),
        'job_deleted:' || old.id || ':' || old.encargado_id);
    end if;
    return old;
  end if;

  v_data := jsonb_build_object('job_id', new.id);

  if new.status = 'finalizado' and old.status is distinct from 'finalizado' then
    perform public.notify_roles(
      array['secretaria', 'admin'], 'job_finished', 'Trabajo finalizado',
      public.job_summary(new) || ' · aprobado por ' || public.actor_name()
        || coalesce(' · ' || public.fmt_eur(new.total_cost), ''),
      v_data, 'job_finished:' || new.id, '/trabajos');
    return new;
  end if;

  -- Cierre, devolución, cancelación y reactivación: avisan sus funciones.
  if new.status is distinct from old.status
     and (new.status in ('pendiente_revision', 'cancelado')
          or old.status in ('pendiente_revision', 'cancelado')) then
    return new;
  end if;

  -- Un trabajo cancelado no genera avisos de cambios
  if new.status = 'cancelado' then
    return new;
  end if;

  if new.job_date is distinct from old.job_date or new.start_time is distinct from old.start_time then
    v_changes := array_append(v_changes, 'fecha u hora'::text);
  end if;
  if new.pickup_point is distinct from old.pickup_point or new.dropoff_point is distinct from old.dropoff_point
     or new.work_point is distinct from old.work_point then
    v_changes := array_append(v_changes, 'dirección'::text);
  end if;
  if new.client_name is distinct from old.client_name or new.client_phone is distinct from old.client_phone then
    v_changes := array_append(v_changes, 'cliente'::text);
  end if;
  if new.job_type is distinct from old.job_type then
    v_changes := array_append(v_changes, 'tipo de trabajo'::text);
  end if;
  if new.details is distinct from old.details then
    v_changes := array_append(v_changes, 'detalles'::text);
  end if;
  if new.price_type is distinct from old.price_type or new.price_amount is distinct from old.price_amount then
    v_changes := array_append(v_changes, 'precio'::text);
  end if;
  if new.status is distinct from old.status then
    v_changes := array_append(v_changes, ('estado: ' || replace(new.status, '_', ' ')));
  end if;

  if new.encargado_id is distinct from old.encargado_id then
    if new.encargado_id is not null then
      perform public.notify(
        new.encargado_id, 'job_assigned', 'Te han asignado un trabajo',
        public.job_summary(new) || ' · eres el encargado.',
        v_data || jsonb_build_object('route', '/employee/trabajos'),
        'job_assigned:' || new.id || ':' || new.encargado_id);
    end if;
    if old.encargado_id is not null then
      perform public.notify(
        old.encargado_id, 'job_unassigned', 'Ya no eres el encargado',
        public.job_summary(new) || ' se ha asignado a otra persona.',
        v_data || jsonb_build_object('route', '/employee/trabajos'),
        'job_unassigned:' || new.id || ':' || old.encargado_id || ':' || extract(epoch from now())::bigint);
    end if;
  elsif array_length(v_changes, 1) > 0 and new.encargado_id is not null then
    perform public.notify(
      new.encargado_id, 'job_updated', 'Trabajo modificado',
      public.job_summary(new) || ' · cambios: ' || array_to_string(v_changes, ', '),
      v_data || jsonb_build_object('route', '/employee/trabajos'),
      'job_updated:' || new.id || ':' || extract(epoch from coalesce(new.updated_at, now()))::bigint);
  end if;

  return new;
end;
$$;

-- =====================================================================
-- Recordatorio del día antes también para el administrador.
-- Antes solo lo recibían la secretaria ("Confirma el trabajo de mañana")
-- y el encargado ("Mañana tienes un trabajo"). Ahora el aviso de
-- "Confirma el trabajo de mañana" llega a secretaria y admin.
-- El resto de la función no cambia.
-- =====================================================================
create or replace function public.enviar_recordatorios()
returns integer
language plpgsql
security definer
set search_path to 'public'
as $$
declare
  v_now timestamp := (now() at time zone 'Europe/Madrid');
  v_today date := v_now::date;
  j public.jobs;
  v_start timestamp;
  v_n int := 0;
  v_place text;
begin
  -- A) Día anterior, a partir de las 10:00
  if v_now::time >= time '10:00' then
    for j in
      select * from public.jobs
       where job_date = v_today + 1
         and status in ('confirmado', 'en_curso')
    loop
      v_place := case when j.job_type = 'mudanza'
                      then nullif(concat_ws(' → ', nullif(j.pickup_point, ''), nullif(j.dropoff_point, '')), '')
                      else nullif(j.work_point, '') end;

      perform public.notify_roles(
        array['secretaria', 'admin'], 'job_reminder_staff',
        '📞 Confirma el trabajo de mañana',
        'Recuerda llamar al cliente para confirmar que el trabajo sigue en pie: '
          || public.job_summary(j)
          || coalesce(' · 📱 ' || nullif(j.client_phone, ''), '') || '.',
        jsonb_build_object('job_id', j.id),
        'reminder_day:' || j.id || ':' || j.job_date, '/trabajos');

      if j.encargado_id is not null then
        perform public.notify(
          j.encargado_id, 'job_reminder',
          '📅 Mañana tienes un trabajo',
          public.job_summary(j) || coalesce(' · 📍 ' || v_place, '')
            || '. Revisa la ficha y las fotos para ir preparado. 💪',
          jsonb_build_object('job_id', j.id, 'route', '/employee/trabajos'),
          'reminder_day:' || j.id || ':' || j.job_date);
      end if;
      v_n := v_n + 1;
    end loop;
  end if;

  -- B) Una hora antes (solo con hora de inicio)
  for j in
    select * from public.jobs
     where job_date = v_today
       and start_time is not null
       and encargado_id is not null
       and status in ('confirmado', 'en_curso')
  loop
    v_start := j.job_date + j.start_time;
    if v_now >= v_start - interval '1 hour' and v_now < v_start then
      v_place := case when j.job_type = 'mudanza'
                      then nullif(concat_ws(' → ', nullif(j.pickup_point, ''), nullif(j.dropoff_point, '')), '')
                      else nullif(j.work_point, '') end;
      perform public.notify(
        j.encargado_id, 'job_reminder',
        '⏰ ¿Estás listo para el trabajo de hoy?',
        'Empieza a las ' || to_char(j.start_time, 'HH24:MI') || ': '
          || public.job_summary(j) || coalesce(' · 📍 ' || v_place, '') || '. ¡Mucho ánimo! 🚚',
        jsonb_build_object('job_id', j.id, 'route', '/employee/trabajos'),
        'reminder_hour:' || j.id || ':' || j.job_date || ':' || j.start_time);
      v_n := v_n + 1;
    end if;
  end loop;

  return v_n;
end;
$$;
commit;
