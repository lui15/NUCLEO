-- Pegar entero en Supabase > SQL Editor > Run. (= migrations/20261129140000_whatsapp_cola_y_registro.sql)
-- Requiere haber ejecutado antes EJECUTAR_EN_SQL_EDITOR_10.sql.
-- =====================================================================
-- FASE 3 (evolución): avisos por WhatsApp (canal extra junto al push)
-- =====================================================================
-- Cómo funciona:
--   1. Cualquier aviso nuevo en public.notifications (los mismos que el push)
--      pasa por enqueue_whatsapp().
--   2. Si el tipo de aviso tiene una plantilla ACTIVA en whatsapp_templates
--      y el destinatario aceptó WhatsApp con un teléfono válido
--      (whatsapp_recipient), se crea una fila QUEUED en notification_log
--      y se llama a la Edge Function send-whatsapp.
--   3. send-whatsapp envía la plantilla por WhatsApp Cloud API y marca
--      SENT o FAILED. Si el fallo es temporal, programa un reintento.
--   4. whatsapp-webhook recibe de Meta DELIVERED / READ / FAILED.
--   5. Cada 5 minutos pg_cron reintenta lo que esté pendiente.
--
-- Seguro por defecto: todas las plantillas empiezan DESACTIVADAS.
-- Hasta que Meta las apruebe y se activen, no se envía nada.
-- Idempotente y sin tocar datos existentes.
-- =====================================================================

begin;

-- ---------------------------------------------------------------------
-- 1) Plantillas: qué aviso se manda con qué plantilla de Meta
-- ---------------------------------------------------------------------
create table if not exists public.whatsapp_templates (
  event_type    text not null,                 -- notifications.type
  locale        text not null default 'es-ES', -- profiles.locale
  template_name text not null,                 -- nombre aprobado en Meta
  language_code text not null default 'es_ES', -- código de idioma en Meta
  enabled       boolean not null default false,
  updated_at    timestamptz not null default now(),
  primary key (event_type, locale)
);

comment on table public.whatsapp_templates is
  'Plantilla de WhatsApp por tipo de aviso e idioma. Variables: {{1}} nombre, {{2}} texto del aviso.';

alter table public.whatsapp_templates enable row level security;

drop policy if exists "whatsapp_templates_staff_read" on public.whatsapp_templates;
create policy "whatsapp_templates_staff_read" on public.whatsapp_templates
  for select to authenticated using (public.is_staff());

drop policy if exists "whatsapp_templates_admin_write" on public.whatsapp_templates;
create policy "whatsapp_templates_admin_write" on public.whatsapp_templates
  for update to authenticated using (public.is_admin()) with check (public.is_admin());

revoke all on public.whatsapp_templates from anon;
grant select, update on public.whatsapp_templates to authenticated;

insert into public.whatsapp_templates (event_type, template_name) values
  ('job_assigned',   'tramo_trabajo_asignado'),
  ('job_unassigned', 'tramo_trabajo_reasignado'),
  ('job_updated',    'tramo_trabajo_modificado'),
  ('job_cancelled',  'tramo_trabajo_cancelado'),
  ('job_review',     'tramo_trabajo_revision'),
  ('job_returned',   'tramo_trabajo_devuelto'),
  ('job_finished',   'tramo_trabajo_finalizado'),
  ('job_reminder',   'tramo_recordatorio_trabajo')
on conflict (event_type, locale) do nothing;

-- ---------------------------------------------------------------------
-- 2) Registro de envíos (NotificationLog)
-- ---------------------------------------------------------------------
create table if not exists public.notification_log (
  id                  uuid primary key default gen_random_uuid(),
  notification_id     uuid references public.notifications(id) on delete set null,
  user_id             uuid not null references public.profiles(id),
  channel             text not null default 'whatsapp' check (channel in ('whatsapp')),
  event_type          text not null,
  template_name       text not null,
  language_code       text not null,
  to_phone            text not null check (to_phone ~ '^\+[1-9][0-9]{7,14}$'),
  variables           jsonb not null default '[]'::jsonb,
  status              text not null default 'QUEUED'
                        check (status in ('QUEUED', 'SENT', 'DELIVERED', 'READ', 'FAILED')),
  attempts            integer not null default 0,
  max_attempts        integer not null default 5,
  next_attempt_at     timestamptz not null default now(),
  locked_until        timestamptz,
  provider_message_id text,
  error_code          text,
  error_message       text,
  created_at          timestamptz not null default now(),
  sent_at             timestamptz,
  delivered_at        timestamptz,
  read_at             timestamptz,
  failed_at           timestamptz,
  updated_at          timestamptz not null default now()
);

create unique index if not exists notification_log_one_per_channel
  on public.notification_log (notification_id, channel) where notification_id is not null;
create unique index if not exists notification_log_wamid
  on public.notification_log (provider_message_id) where provider_message_id is not null;
create index if not exists notification_log_due
  on public.notification_log (next_attempt_at) where status = 'QUEUED';
create index if not exists notification_log_user
  on public.notification_log (user_id, created_at desc);

comment on table public.notification_log is
  'Un registro por aviso enviado fuera de la app (WhatsApp). Estados: QUEUED, SENT, DELIVERED, READ, FAILED.';

alter table public.notification_log enable row level security;

drop policy if exists "notification_log_select" on public.notification_log;
create policy "notification_log_select" on public.notification_log
  for select to authenticated
  using (public.is_staff() or user_id = auth.uid());
-- Sin políticas de escritura: solo escriben las funciones del backend.

revoke all on public.notification_log from anon;
revoke insert, update, delete, truncate on public.notification_log from authenticated;
grant select on public.notification_log to authenticated;

-- ---------------------------------------------------------------------
-- 3) Texto seguro para una variable de plantilla
--    (Meta no admite saltos de línea, tabuladores ni 4 espacios seguidos)
-- ---------------------------------------------------------------------
create or replace function public.wa_param(p text, p_max integer default 900)
returns text language sql immutable set search_path = public
as $$
  select left(coalesce(nullif(btrim(regexp_replace(coalesce(p, ''), '[\r\n\t]+| {4,}', ' ', 'g')), ''), '-'), p_max);
$$;

-- ---------------------------------------------------------------------
-- 4) Llamada a send-whatsapp (misma protección que send-push)
-- ---------------------------------------------------------------------
create or replace function public.call_send_whatsapp(p_body jsonb)
returns void language plpgsql security definer set search_path = public
as $$
declare v_secret text;
begin
  select decrypted_secret into v_secret
    from vault.decrypted_secrets where name = 'tramo_webhook_secret' limit 1;
  if v_secret is null then
    return;   -- sin secreto: queda en cola y lo recoge el reintento
  end if;

  perform net.http_post(
    url := 'https://cheyhtidyfthlgodzrhh.supabase.co/functions/v1/send-whatsapp',
    body := p_body,
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-webhook-secret', v_secret),
    timeout_milliseconds := 10000);
exception when others then
  return;     -- nunca bloquea la operación principal
end;
$$;

-- ---------------------------------------------------------------------
-- 5) Encolar: cada aviso nuevo, si procede, crea su envío por WhatsApp
-- ---------------------------------------------------------------------
create or replace function public.enqueue_whatsapp()
returns trigger language plpgsql security definer set search_path = public
as $$
declare
  r   record;
  t   public.whatsapp_templates;
  v_id uuid;
begin
  select * into r from public.whatsapp_recipient(new.user_id) limit 1;
  if not found then
    return new;     -- no aceptó WhatsApp o no tiene teléfono válido
  end if;

  select * into t
    from public.whatsapp_templates w
   where w.event_type = new.type and w.enabled
     and w.locale in (r.locale, 'es-ES')
   order by (w.locale = r.locale) desc
   limit 1;
  if not found then
    return new;     -- este aviso no va por WhatsApp (o la plantilla está apagada)
  end if;

  insert into public.notification_log
    (notification_id, user_id, event_type, template_name, language_code, to_phone, variables)
  values
    (new.id, new.user_id, new.type, t.template_name, t.language_code, r.phone,
     jsonb_build_array(public.wa_param(split_part(r.full_name, ' ', 1), 60),
                       public.wa_param(new.body)))
  on conflict do nothing
  returning id into v_id;

  if v_id is not null then
    perform public.call_send_whatsapp(jsonb_build_object('log_id', v_id));
  end if;
  return new;
exception when others then
  return new;       -- un fallo de WhatsApp nunca bloquea el aviso ni el push
end;
$$;

drop trigger if exists enqueue_whatsapp_notifications on public.notifications;
create trigger enqueue_whatsapp_notifications after insert on public.notifications
  for each row execute function public.enqueue_whatsapp();

-- ---------------------------------------------------------------------
-- 6) Reservar envíos (lo usa send-whatsapp con service_role)
--    Evita que dos ejecuciones manden el mismo mensaje.
-- ---------------------------------------------------------------------
create or replace function public.claim_whatsapp(p_log uuid default null, p_limit integer default 20)
returns setof public.notification_log
language plpgsql security definer set search_path = public
as $$
begin
  return query
  update public.notification_log l
     set attempts = l.attempts + 1,
         locked_until = now() + interval '2 minutes',
         updated_at = now()
   where l.id in (
     select x.id from public.notification_log x
      where x.status = 'QUEUED'
        and x.attempts < x.max_attempts
        and x.next_attempt_at <= now()
        and (x.locked_until is null or x.locked_until < now())
        and (p_log is null or x.id = p_log)
      order by x.next_attempt_at
      limit greatest(1, least(coalesce(p_limit, 20), 50))
      for update skip locked)
  returning l.*;
end;
$$;

-- Resultado de un intento de envío
create or replace function public.finish_whatsapp(
  p_log uuid, p_ok boolean, p_wamid text default null,
  p_retry boolean default false, p_error_code text default null, p_error text default null)
returns void language plpgsql security definer set search_path = public
as $$
declare l public.notification_log;
begin
  select * into l from public.notification_log where id = p_log for update;
  if not found then return; end if;

  if p_ok then
    update public.notification_log
       set status = 'SENT', provider_message_id = p_wamid, sent_at = now(),
           locked_until = null, error_code = null, error_message = null, updated_at = now()
     where id = p_log;
  elsif p_retry and l.attempts < l.max_attempts then
    update public.notification_log
       set locked_until = null,
           next_attempt_at = now() + case l.attempts
                                       when 1 then interval '1 minute'
                                       when 2 then interval '5 minutes'
                                       when 3 then interval '15 minutes'
                                       else interval '60 minutes' end,
           error_code = left(p_error_code, 40), error_message = left(p_error, 500), updated_at = now()
     where id = p_log;
  else
    update public.notification_log
       set status = 'FAILED', failed_at = now(), locked_until = null,
           error_code = left(p_error_code, 40), error_message = left(p_error, 500), updated_at = now()
     where id = p_log;
  end if;
end;
$$;

-- Estado que llega por el webhook de Meta (nunca retrocede: READ no vuelve a DELIVERED)
create or replace function public.whatsapp_status_update(
  p_wamid text, p_status text, p_at timestamptz default now(),
  p_error_code text default null, p_error text default null)
returns boolean language plpgsql security definer set search_path = public
as $$
declare
  l public.notification_log;
  v_new text := upper(coalesce(p_status, ''));
  v_rank_old int;
  v_rank_new int;
begin
  if v_new not in ('SENT', 'DELIVERED', 'READ', 'FAILED') then
    return false;
  end if;

  select * into l from public.notification_log where provider_message_id = p_wamid for update;
  if not found then return false; end if;

  v_rank_old := case l.status when 'QUEUED' then 0 when 'SENT' then 1 when 'DELIVERED' then 2
                              when 'READ' then 3 when 'FAILED' then 4 end;
  v_rank_new := case v_new when 'SENT' then 1 when 'DELIVERED' then 2 when 'READ' then 3 when 'FAILED' then 4 end;

  -- FAILED solo cuenta si aún no se había entregado
  if v_new = 'FAILED' and v_rank_old in (2, 3) then return false; end if;
  if v_new <> 'FAILED' and v_rank_new <= v_rank_old then return false; end if;

  update public.notification_log
     set status = v_new,
         sent_at      = coalesce(sent_at, case when v_new in ('SENT', 'DELIVERED', 'READ') then p_at end),
         delivered_at = coalesce(delivered_at, case when v_new in ('DELIVERED', 'READ') then p_at end),
         read_at      = case when v_new = 'READ' then p_at else read_at end,
         failed_at    = case when v_new = 'FAILED' then p_at else failed_at end,
         error_code   = case when v_new = 'FAILED' then left(p_error_code, 40) else error_code end,
         error_message = case when v_new = 'FAILED' then left(p_error, 500) else error_message end,
         updated_at = now()
   where id = l.id;
  return true;
end;
$$;

-- ---------------------------------------------------------------------
-- 7) Reintentos: cada 5 minutos, si hay algo pendiente, se procesa
-- ---------------------------------------------------------------------
create or replace function public.whatsapp_retry_due()
returns void language plpgsql security definer set search_path = public
as $$
begin
  if exists (select 1 from public.notification_log
              where status = 'QUEUED' and attempts < max_attempts and next_attempt_at <= now()
                and (locked_until is null or locked_until < now())) then
    perform public.call_send_whatsapp(jsonb_build_object('process_queue', true));
  end if;

  -- Lo que agotó los intentos queda como FAILED
  update public.notification_log
     set status = 'FAILED', failed_at = now(), updated_at = now(),
         error_message = coalesce(error_message, 'Sin respuesta tras varios intentos')
   where status = 'QUEUED' and attempts >= max_attempts
     and (locked_until is null or locked_until < now());
end;
$$;

do $$
begin
  if exists (select 1 from cron.job where jobname = 'tramo-whatsapp-reintentos') then
    perform cron.unschedule('tramo-whatsapp-reintentos');
  end if;
  perform cron.schedule('tramo-whatsapp-reintentos', '*/5 * * * *', 'select public.whatsapp_retry_due();');
end $$;

-- ---------------------------------------------------------------------
-- 8) Permisos
-- ---------------------------------------------------------------------
revoke execute on function
  public.wa_param(text, integer),
  public.call_send_whatsapp(jsonb),
  public.enqueue_whatsapp(),
  public.claim_whatsapp(uuid, integer),
  public.finish_whatsapp(uuid, boolean, text, boolean, text, text),
  public.whatsapp_status_update(text, text, timestamptz, text, text),
  public.whatsapp_retry_due()
  from public, anon, authenticated;

grant execute on function
  public.claim_whatsapp(uuid, integer),
  public.finish_whatsapp(uuid, boolean, text, boolean, text, text),
  public.whatsapp_status_update(text, text, timestamptz, text, text)
  to service_role;

commit;
