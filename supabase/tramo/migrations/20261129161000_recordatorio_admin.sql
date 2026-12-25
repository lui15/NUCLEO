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
