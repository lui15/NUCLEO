-- Pegar entero en Supabase > SQL Editor > Run. (= migrations/20261129120000_perfil_contacto_whatsapp.sql)
-- Requiere haber ejecutado antes EJECUTAR_EN_SQL_EDITOR_9.sql.
-- =====================================================================
-- FASE 2 (evolución): datos de contacto y preferencias del perfil
-- =====================================================================
-- profiles.phone            Teléfono en formato internacional E.164 (+34600000000)
-- profiles.notify_whatsapp  Acepta recibir avisos por WhatsApp
-- profiles.locale           Idioma de los avisos (es-ES por defecto)
-- profiles.timezone         Zona horaria (Europe/Madrid por defecto)
--
-- Cada usuario puede cambiar SUS datos de contacto (además de la foto).
-- El administrador y la secretaría los cambian desde admin-users.
-- Idempotente y sin tocar datos existentes.
-- =====================================================================

begin;

alter table public.profiles add column if not exists phone text;
alter table public.profiles add column if not exists notify_whatsapp boolean not null default false;
alter table public.profiles add column if not exists locale text not null default 'es-ES';
alter table public.profiles add column if not exists timezone text not null default 'Europe/Madrid';

alter table public.profiles drop constraint if exists profiles_phone_e164;
alter table public.profiles add constraint profiles_phone_e164
  check (phone is null or phone ~ '^\+[1-9][0-9]{7,14}$');

alter table public.profiles drop constraint if exists profiles_locale_check;
alter table public.profiles add constraint profiles_locale_check
  check (locale in ('es-ES', 'en-US', 'pt-PT', 'ro-RO', 'fr-FR'));

alter table public.profiles drop constraint if exists profiles_timezone_check;
alter table public.profiles add constraint profiles_timezone_check
  check (timezone ~ '^[A-Za-z]+(/[A-Za-z_+-]+)+$' or timezone = 'UTC');

-- Sin teléfono no se puede activar WhatsApp
alter table public.profiles drop constraint if exists profiles_whatsapp_needs_phone;
alter table public.profiles add constraint profiles_whatsapp_needs_phone
  check (not notify_whatsapp or phone is not null);

-- El mismo número no puede estar en dos cuentas activas
create unique index if not exists profiles_phone_unique
  on public.profiles (phone) where phone is not null and deleted_at is null;

-- ---------------------------------------------------------------------
-- Protección de campos: el propio usuario solo cambia foto y contacto
-- ---------------------------------------------------------------------
create or replace function public.protect_privileged_profile_fields()
returns trigger
language plpgsql
security definer
set search_path to 'public'
as $$
declare
  v_avatar text;
  v_phone text;
  v_wa boolean;
  v_locale text;
  v_tz text;
  v_type text;
  v_rate numeric;
  v_method text;
  v_fixed numeric;
begin
  if public.is_backend_call() or pg_trigger_depth() > 1 then
    return new;
  end if;

  if public.is_admin() then
    if new.id = auth.uid() and (new.role is distinct from old.role
        or new.account_status is distinct from old.account_status
        or new.is_active is distinct from old.is_active) then
      raise exception 'No puedes cambiar tu propio rol ni el estado de tu cuenta' using errcode = '42501';
    end if;
    if new.role = 'admin' and old.role <> 'admin' then
      raise exception 'No se puede asignar el rol de administrador desde la app' using errcode = '42501';
    end if;
    new.username := old.username;
    new.email := old.email;
    new.failed_login_attempts := old.failed_login_attempts;
    new.locked_until := old.locked_until;
    return new;
  end if;

  -- Cambio de salario hecho por change_salary(): solo campos de salario
  if coalesce(current_setting('tramo.salary_flow', true), '') = 'on' then
    v_type := new.salary_type;
    v_rate := new.salary_rate;
    v_method := new.payment_method;
    v_fixed := new.fixed_salary;
    new := old;
    new.salary_type := v_type;
    new.salary_rate := v_rate;
    new.payment_method := v_method;
    new.fixed_salary := v_fixed;
    new.updated_at := now();
    return new;
  end if;

  -- Resto de usuarios: solo su foto y sus datos de contacto
  v_avatar := new.avatar_path;
  v_phone := new.phone;
  v_wa := new.notify_whatsapp;
  v_locale := new.locale;
  v_tz := new.timezone;
  new := old;
  if old.id = auth.uid() then
    new.avatar_path := v_avatar;
    new.phone := v_phone;
    new.notify_whatsapp := v_wa;
    new.locale := v_locale;
    new.timezone := v_tz;
  else
    new.avatar_path := v_avatar;
  end if;
  new.updated_at := now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------
-- Destinatario de WhatsApp válido (lo usará la Fase 3)
-- ---------------------------------------------------------------------
create or replace function public.whatsapp_recipient(p_user uuid)
returns table(id uuid, full_name text, phone text, locale text, timezone text)
language sql
stable
security definer
set search_path to 'public'
as $$
  select p.id, p.full_name, p.phone, p.locale, p.timezone
    from public.profiles p
   where p.id = p_user
     and p.is_active
     and p.account_status = 'activo'
     and p.deleted_at is null
     and p.notify_whatsapp
     and p.phone ~ '^\+[1-9][0-9]{7,14}$';
$$;

revoke all on function public.whatsapp_recipient(uuid) from public, anon, authenticated;

commit;
