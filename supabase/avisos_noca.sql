-- (27-12, Luis) Los avisos de NOCA suenan en el móvil, como los de los agentes.
-- NOCA guarda el aviso en cos_avisos; los agentes ya avisan por su cuenta con cos_avisar_luis, por eso solo se miran los suyos.
create or replace function public.cos_aviso_noca()
returns trigger
language plpgsql
security definer
set search_path to ''
as $function$
begin
  perform public.cos_avisar_luis(new.titulo, new.texto, 'observaciones', 'cos_avisos', new.id::text);
  return null;
exception when others then
  return null; -- si el móvil falla, el aviso queda guardado igual
end $function$;

revoke all on function public.cos_aviso_noca() from public, anon, authenticated;

drop trigger if exists aviso_noca_al_movil on public.cos_avisos;
create trigger aviso_noca_al_movil
after insert on public.cos_avisos
for each row when (new.agente = 'NOCA')
execute function public.cos_aviso_noca();
