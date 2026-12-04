-- APLICADA con el sí de Luis (4-12-2026, migración visitas_calendario). Visitas de la empresa en el calendario (cos_eventos, categoría «visita»).
-- Solo añade: no borra ni cambia datos.
alter table public.cos_eventos drop constraint cos_eventos_categoria_check;
alter table public.cos_eventos add constraint cos_eventos_categoria_check
  check (categoria = any (array['gimnasio','personal','salud','familia','empresa','recordatorio','otros','visita']));
alter table public.cos_eventos add column if not exists tipo_visita text check (tipo_visita is null or tipo_visita in ('mudanza','montaje','reforma','otra'));
alter table public.cos_eventos add column if not exists lugar text check (lugar is null or char_length(lugar) <= 160);
alter table public.cos_eventos add column if not exists asignados uuid[] not null default '{}';
