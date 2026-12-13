-- SIN APLICAR (11-12-2026): el permiso automático lo bloqueó; falta el sí de Luis.
-- Pedido por Luis el 11-12-2026: aviso al móvil con cada cambio y un informe diario de las webs.
-- Solo avisa de cambios hechos por una persona con sesión (auth.uid()); el banco y las tareas automáticas no.
-- Deshacer: drop function public.cos_avisar_cambio() cascade; select cron.unschedule('nucleo-informe-webs'); drop function public.cos_informe_webs();

create or replace function public.cos_avisar_cambio()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  quien uuid := auth.uid();
  r jsonb;
  antes jsonb;
  verbo text := case tg_op when 'INSERT' then 'añadido' when 'DELETE' then 'borrado' else 'cambiado' end;
  titulo text; cuerpo text; ruta text := '#dinero';
  m date := date_trunc('month', (now() at time zone 'Europe/Madrid'))::date;
  queda numeric;
begin
  if quien is null then return null; end if;
  r := case when tg_op = 'DELETE' then to_jsonb(old) else to_jsonb(new) end;
  if tg_op = 'UPDATE' then
    antes := to_jsonb(old);
    if (antes - 'updated_at') = (r - 'updated_at') then return null; end if;
  end if;
  -- freno: como mucho 6 avisos de cambios por minuto
  if (select count(distinct n.dedupe_key) from public.notifications n where n.type = 'cos_cambio' and n.created_at > now() - interval '1 minute') >= 6 then
    return null;
  end if;

  if tg_table_name = 'expenses' then
    ruta := '#negocio';
    titulo := '🧾 Gasto ' || verbo;
    cuerpo := concat_ws(' · ', initcap(r->>'expense_type'), public.fmt_eur((r->>'amount')::numeric), nullif(r->>'description', ''));
    select coalesce((select sum(coalesce(j.closed_price, case when j.price_type = 'fijo' then j.price_amount end, j.total_cost, 0))
                       from public.jobs j where j.status = 'finalizado' and j.job_date >= m and j.job_date < m + interval '1 month'), 0)
         - coalesce((select sum(e.amount) from public.expenses e where e.expense_date >= m and e.expense_date < m + interval '1 month'), 0)
      into queda;
    cuerpo := cuerpo || ' · Te queda este mes: ' || public.fmt_eur(queda);
  elsif tg_table_name = 'fin_movs' then
    titulo := case r->>'tipo' when 'extra' then '💸 Gasto ' when 'variable' then '💶 Ingreso ' when 'cobro' then '💶 Cobro ' when 'ahorro' then '🐖 Ahorro ' else '💶 Movimiento ' end || verbo;
    cuerpo := concat_ws(' · ', nullif(coalesce(r->>'concepto', r->>'sub'), ''), public.fmt_eur((r->>'monto')::numeric), nullif(r->>'banco', ''));
  elsif tg_table_name = 'fin_fijos' then
    titulo := case when r->>'sentido' = 'ingreso' then '📌 Ingreso fijo ' else '📌 Gasto fijo ' end || verbo;
    cuerpo := concat_ws(' · ', r->>'nombre', public.fmt_eur((r->>'monto')::numeric), nullif(r->>'banco', ''));
  elsif tg_table_name = 'fin_deudas' then
    titulo := '🤝 Deuda ' || case verbo when 'añadido' then 'añadida' when 'borrado' then 'borrada' else 'cambiada' end;
    cuerpo := concat_ws(' · ', r->>'nombre', public.fmt_eur((r->>'total')::numeric));
  elsif tg_table_name = 'fin_meses' then
    titulo := '✅ Mi dinero actualizado';
    cuerpo := case when tg_op = 'UPDATE' and antes->>'nomina' is distinct from r->>'nomina'
                   then 'Nómina: ' || coalesce(public.fmt_eur((r->>'nomina')::numeric), 'quitada')
                   else 'Has marcado pagos o cobros del mes ' || (r->>'mes') end;
  elsif tg_table_name = 'cos_eventos' then
    ruta := '#calendario';
    titulo := '📅 Agenda: ' || verbo;
    cuerpo := concat_ws(' · ', r->>'titulo', to_char((r->>'fecha')::date, 'DD/MM'), left(r->>'hora_ini', 5));
  elsif tg_table_name = 'jobs' then
    -- crear, borrar, cerrar y cancelar ya avisan por su cuenta
    if r->>'status' is distinct from antes->>'status' then return null; end if;
    if exists (select 1 from public.fin_duenos d where d.user_id::text = r->>'encargado_id') then return null; end if;
    ruta := '#negocio';
    titulo := '🚚 Trabajo cambiado';
    cuerpo := public.job_summary(new);
  else
    return null;
  end if;

  if not exists (select 1 from public.fin_duenos d where d.user_id = quien) then
    cuerpo := cuerpo || ' · por ' || public.actor_name();
  end if;
  perform public.cos_avisar('cos_cambio', titulo, cuerpo, 'cambio-' || gen_random_uuid()::text, jsonb_build_object('ruta', ruta));
  return null;
exception when others then
  return null; -- un aviso que falla nunca impide guardar
end $$;

revoke all on function public.cos_avisar_cambio() from public, anon, authenticated;

create or replace trigger cos_cambio after insert or update or delete on public.expenses for each row execute function public.cos_avisar_cambio();
create or replace trigger cos_cambio after insert or update or delete on public.fin_movs for each row execute function public.cos_avisar_cambio();
create or replace trigger cos_cambio after insert or update or delete on public.fin_fijos for each row execute function public.cos_avisar_cambio();
create or replace trigger cos_cambio after insert or update or delete on public.fin_deudas for each row execute function public.cos_avisar_cambio();
create or replace trigger cos_cambio after insert or update on public.fin_meses for each row execute function public.cos_avisar_cambio();
create or replace trigger cos_cambio after insert or update or delete on public.cos_eventos for each row execute function public.cos_avisar_cambio();
create or replace trigger cos_cambio after update on public.jobs for each row execute function public.cos_avisar_cambio();

-- Informe diario de las webs (Google tarda 1 o 2 días en dar las cifras: se dice de qué día son)
create or replace function public.cos_informe_webs()
returns text language plpgsql security definer set search_path = '' as $$
declare
  hoy date := (now() at time zone 'Europe/Madrid')::date;
  mx date;
  v_tit text; v_res text; v_cont text;
begin
  select max(fecha) into mx from webby.metrics_daily;
  if mx is null then return 'sin datos'; end if;
  v_tit := 'Informe de las webs · ' || to_char(hoy, 'DD/MM');
  if exists (select 1 from public.cos_informes i where i.titulo = v_tit and i.created_at > now() - interval '2 days') then
    return 'ya hecho';
  end if;

  with x as (
    select s.nombre,
      coalesce(sum(d.impresiones) filter (where d.fecha = mx), 0) imp1,
      coalesce(sum(d.clics) filter (where d.fecha = mx), 0) cl1,
      coalesce(sum(d.impresiones) filter (where d.fecha > mx - 7), 0) imp7,
      coalesce(sum(d.impresiones) filter (where d.fecha <= mx - 7), 0) imp0,
      coalesce(sum(d.clics) filter (where d.fecha > mx - 7), 0) cl7,
      coalesce(sum(d.clics) filter (where d.fecha <= mx - 7), 0) cl0,
      coalesce(sum(d.sesiones) filter (where d.fecha > mx - 7), 0) vis7,
      coalesce(sum(d.sesiones) filter (where d.fecha <= mx - 7), 0) vis0,
      coalesce(sum(d.conversiones) filter (where d.fecha > mx - 7), 0) con7,
      coalesce(sum(d.conversiones) filter (where d.fecha <= mx - 7), 0) con0
    from webby.sites s join webby.metrics_daily d on d.site_id = s.id
    where d.fecha > mx - 14 and d.fecha <= mx
    group by s.nombre)
  select
    string_agg(format('%s: %s visitas, %s contactos', nombre, vis7, con7), ' · ' order by nombre),
    string_agg(format(E'%s\n- El %s en Google: visto %s veces, %s clics.\n- Últimos 7 días (antes): visto %s (%s) · clics %s (%s) · visitas %s (%s) · contactos %s (%s).',
      upper(nombre), to_char(mx, 'DD/MM'), imp1, cl1, imp7, imp0, cl7, cl0, vis7, vis0, con7, con0), E'\n\n' order by nombre)
  into v_res, v_cont from x;

  v_res := '7 días hasta el ' || to_char(mx, 'DD/MM') || ' · ' || v_res;
  v_cont := v_cont || E'\n\n«Contactos» son los clics a WhatsApp, llamada o formulario que mide Analytics. Entre paréntesis, los 7 días anteriores.';
  insert into public.cos_informes (tipo, agente, titulo, periodo_desde, periodo_hasta, resumen, contenido)
  values ('diario', 'seo', v_tit, mx - 6, mx, v_res, v_cont);
  perform public.cos_avisar('cos_informe', '📊 ' || v_tit, v_res, 'informe-webs-' || hoy, jsonb_build_object('ruta', '#avisos?f=inf'));
  return 'hecho';
end $$;

revoke all on function public.cos_informe_webs() from public, anon, authenticated;

-- Cada día a las 07:00 de Madrid en invierno (06:00 UTC), después de traer los datos de Google
select cron.schedule('nucleo-informe-webs', '0 6 * * *', 'select public.cos_informe_webs()');
