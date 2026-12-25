-- Avisos de Luis (21-12-2026): 1 día antes, 2 horas antes y 30 min antes de cada cosa.
--  · Eventos del calendario (cos_eventos): los tres avisos, solo a Luis (fin_duenos).
--  · Trabajos (jobs): el de «1 día antes» ya lo manda enviar_recordatorios() (a admin/secretaria y al encargado);
--    aquí se añaden los de 2 h y 30 min, a Luis y al encargado si es otra persona.
--  · Se quita el aviso de 30 min de cos_tick (lo hace ahora esta función) y el de «1 hora antes» de enviar_recordatorios.
-- Cada aviso sale una sola vez (dedupe). Si algo se crea tarde, solo sale el aviso de la etapa en la que está.
-- Deshacer: select cron.unschedule('nucleo-avisos-programados'); drop function public.cos_avisos_programados();
--           y volver a crear cos_tick / enviar_recordatorios con su versión anterior (bloque de eventos y bloque B).

create or replace function public.cos_avisos_programados()
returns int
language plpgsql
security definer
set search_path to ''
as $$
declare
  ahora timestamp := now() at time zone 'Europe/Madrid';
  hoy date := (now() at time zone 'Europe/Madrid')::date;
  d date; e public.cos_eventos; j public.jobs; ini timestamp; et text; cuando text; lugar text; n int := 0;
  luis uuid;
begin
  select user_id into luis from public.fin_duenos order by created_at limit 1;

  -- Eventos: hoy y mañana
  foreach d in array array[hoy, hoy + 1] loop
    for e in select * from public.cos_eventos ev
              where ev.avisar and not ev.todo_el_dia and ev.hora_ini is not null and public.cos_ocurre(ev, d) loop
      ini := d + e.hora_ini;
      et := case when ahora >= ini - interval '30 minutes' then '30'
                 when ahora >= ini - interval '2 hours' then '120'
                 when ahora >= ini - interval '1 day' then '1440' end;
      continue when et is null or ahora >= ini;
      cuando := case et when '1440' then 'Mañana a las ' when '120' then 'En 2 horas, a las ' else 'En 30 min, a las ' end
                || to_char(e.hora_ini, 'HH24:MI');
      perform public.cos_avisar('cos_evento', '📅 ' || e.titulo, cuando || coalesce(' · 📍 ' || nullif(e.lugar, ''), '') || coalesce(' · ' || nullif(e.notas, ''), ''),
        'cos-ev-' || e.id || '-' || d || '-' || et, jsonb_build_object('evento_id', e.id));
      n := n + 1;
    end loop;
  end loop;

  -- Trabajos: 2 h y 30 min antes (el de 1 día antes lo manda enviar_recordatorios)
  for j in select * from public.jobs
            where job_date in (hoy, hoy + 1) and start_time is not null and status in ('confirmado', 'en_curso') loop
    ini := j.job_date + j.start_time;
    et := case when ahora >= ini - interval '30 minutes' then '30'
               when ahora >= ini - interval '2 hours' then '120' end;
    continue when et is null or ahora >= ini;
    lugar := case when j.job_type = 'mudanza'
                  then nullif(concat_ws(' → ', nullif(j.pickup_point, ''), nullif(j.dropoff_point, '')), '')
                  else nullif(j.work_point, '') end;
    cuando := case et when '120' then 'En 2 horas, a las ' else 'En 30 min, a las ' end || to_char(j.start_time, 'HH24:MI');
    if luis is not null then
      perform public.notify(luis, 'job_reminder', '⏰ ' || public.job_summary(j),
        cuando || coalesce(' · 📍 ' || lugar, ''), jsonb_build_object('job_id', j.id, 'route', '/trabajos'),
        'aviso-' || et || ':' || j.id || ':' || j.job_date || ':' || j.start_time);
    end if;
    if j.encargado_id is not null and j.encargado_id is distinct from luis then
      perform public.notify(j.encargado_id, 'job_reminder', '⏰ Trabajo a las ' || to_char(j.start_time, 'HH24:MI'),
        cuando || ': ' || public.job_summary(j) || coalesce(' · 📍 ' || lugar, '') || '. ¡Mucho ánimo! 🚚',
        jsonb_build_object('job_id', j.id, 'route', '/employee/trabajos'),
        'aviso-' || et || ':' || j.id || ':' || j.job_date || ':' || j.start_time);
    end if;
    n := n + 1;
  end loop;
  return n;
end $$;

revoke all on function public.cos_avisos_programados() from public, anon, authenticated;

select cron.schedule('nucleo-avisos-programados', '* * * * *', 'select public.cos_avisos_programados();');
