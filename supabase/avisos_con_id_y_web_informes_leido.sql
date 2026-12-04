-- APLICADA con el sí de Luis (4-12-2026, migración avisos_con_id_y_web_informes_leido). Nada se borra ni cambia de sus datos.
alter table public.cos_web_informes add column if not exists leido boolean not null default false;
drop function if exists public.cos_avisar_luis(text, text, text);
create function public.cos_avisar_luis(p_titulo text, p_texto text default '', p_destino text default 'observaciones', p_tabla text default null, p_id text default null)
 returns text language plpgsql security definer set search_path to ''
as $function$
declare v_ruta text := '#' || case when p_destino in ('observaciones','propuestas','webs','mejoras','agentes') then p_destino else 'observaciones' end;
        v_data jsonb := jsonb_build_object('ruta', v_ruta);
begin
  if p_tabla is not null and p_id is not null then v_data := v_data || jsonb_build_object('tabla', p_tabla, 'id', p_id); end if;
  perform public.cos_avisar('cos_agente', p_titulo, coalesce(p_texto, ''), 'agente-' || gen_random_uuid()::text, v_data);
  return 'avisado';
end $function$;
revoke all on function public.cos_avisar_luis(text, text, text, text, text) from public, anon, authenticated;
grant execute on function public.cos_avisar_luis(text, text, text, text, text) to service_role;
