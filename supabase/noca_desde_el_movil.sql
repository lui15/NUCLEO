-- NOCA de la laptop, mandada desde el móvil (Luis, 27-12-2026).
-- Añade una orden («noca») a la lista cerrada y un sitio para la respuesta. Solo lo ve su dueño: la tabla ya tiene esa regla.
-- La respuesta se borra al leerla en el móvil y, si no, la quita la laptop al cabo de una hora.
-- Para deshacer: alter table public.cos_pc_ordenes drop column respuesta; y volver a crear la regla sin 'noca'.
alter table public.cos_pc_ordenes add column if not exists respuesta text check (char_length(respuesta) <= 8000);
alter table public.cos_pc_ordenes drop constraint cos_pc_ordenes_accion_check;
alter table public.cos_pc_ordenes add constraint cos_pc_ordenes_accion_check check (accion in ('sonido','parar_sonido','volumen','noche','dia','abrir','alarmas','apagar_alarma','posponer_alarma','comprobar','noca'));
