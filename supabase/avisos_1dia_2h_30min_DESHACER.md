# Deshacer los avisos de 1 día / 2 h / 30 min (21-12-2026)

1. `select cron.unschedule('nucleo-avisos-programados'); drop function public.cos_avisos_programados();`
2. En `public.cos_tick()` volver a poner, después del bloque de recordatorios, el bloque de eventos:

```sql
  if a.avisar_eventos then
    for e in select * from public.cos_eventos ev where ev.avisar and not ev.todo_el_dia and ev.hora_ini is not null and public.cos_ocurre(ev, hoy)
        and ahora >= (hoy + ev.hora_ini) - make_interval(mins => a.minutos_antes) and ahora < hoy + ev.hora_ini loop
      perform public.cos_avisar('cos_evento', '📅 ' || e.titulo || ' a las ' || to_char(e.hora_ini, 'HH24:MI'),
        case when a.minutos_antes > 0 then 'Empieza en ' || greatest(1, ceil(extract(epoch from ((hoy + e.hora_ini) - ahora)) / 60))::int || ' min' else 'Empieza ahora' end || coalesce(' · ' || e.notas, ''),
        'cos-ev-' || e.id || '-' || hoy, jsonb_build_object('evento_id', e.id));
    end loop;
  end if;
```

3. En `public.enviar_recordatorios()` volver a poner el bloque «B) Una hora antes» (aviso al encargado 1 h antes,
   título «⏰ ¿Estás listo para el trabajo de hoy?», dedupe 'reminder_hour:' || id || ':' || fecha || ':' || hora).
