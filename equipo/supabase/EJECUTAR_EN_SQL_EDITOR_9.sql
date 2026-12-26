-- Pegar entero en Supabase > SQL Editor > Run. (= migrations/20261129100000_estados_cancelacion_historial.sql)
-- =====================================================================
-- FASE 1 (evolución): máquina de estados, cancelación e historial
-- =====================================================================
-- Ciclo de vida de un trabajo (único sitio donde se cambian estados):
--
--   confirmado ──cerrar_trabajo──▶ pendiente_revision ──aprobar_trabajo──▶ finalizado
--        ▲                                │
--        └────────devolver_trabajo────────┘
--   confirmado / pendiente_revision ──cancelar_trabajo──▶ cancelado
--   cancelado ──reactivar_trabajo──▶ confirmado
--
-- Compatible con los datos actuales: no toca trabajos existentes.
-- Idempotente: se puede ejecutar más de una vez.
-- =====================================================================

begin;

-- ---------------------------------------------------------------------
-- 1) Estado 'cancelado' y columnas de cancelación
-- ---------------------------------------------------------------------
do $$
declare c text;
begin
  for c in select conname from pg_constraint
            where conrelid = 'public.jobs'::regclass and contype = 'c'
              and pg_get_constraintdef(oid) ilike '%status%pendiente_revision%'
  loop
    execute format('alter table public.jobs drop constraint %I', c);
  end loop;
end $$;

alter table public.jobs
  add constraint jobs_status_check
  check (status in ('pendiente', 'confirmado', 'en_curso', 'pendiente_revision', 'finalizado', 'cancelado'));

alter table public.jobs add column if not exists cancel_reason text;
alter table public.jobs add column if not exists cancelled_by  uuid references public.profiles(id);
alter table public.jobs add column if not exists cancelled_at  timestamptz;

-- ---------------------------------------------------------------------
-- 2) Historial auditable de estados
-- ---------------------------------------------------------------------
create table if not exists public.job_status_history (
  id          bigint generated always as identity primary key,
  job_id      uuid not null references public.jobs(id) on delete cascade,
  from_status text,
  to_status   text not null,
  changed_by  uuid references public.profiles(id),
  changed_at  timestamptz not null default now(),
  note        text
);

create index if not exists job_status_history_job_idx
  on public.job_status_history (job_id, changed_at);

alter table public.job_status_history enable row level security;

drop policy if exists "job_status_history_select" on public.job_status_history;
create policy "job_status_history_select" on public.job_status_history
  for select to authenticated
  using (public.can_access_job(job_id));
-- Sin políticas de insert/update/delete: solo escribe el trigger.

revoke all on public.job_status_history from anon;
grant select on public.job_status_history to authenticated;

create or replace function public.log_job_status()
returns trigger
language plpgsql
security definer
set search_path to 'public'
as $$
declare
  v_note text;
begin
  if tg_op = 'UPDATE' and new.status is not distinct from old.status then
    return new;
  end if;

  v_note := case
    when new.status = 'cancelado' then new.cancel_reason
    when new.status = 'pendiente_revision' then new.close_note
    when tg_op = 'UPDATE' and old.status = 'pendiente_revision'
         and new.status <> 'finalizado' then new.return_reason
    else null
  end;

  insert into public.job_status_history (job_id, from_status, to_status, changed_by, note)
  values (new.id,
          case when tg_op = 'UPDATE' then old.status end,
          new.status,
          auth.uid(),
          left(v_note, 500));
  return new;
end;
$$;

drop trigger if exists log_job_status on public.jobs;
create trigger log_job_status
  after insert or update of status on public.jobs
  for each row execute function public.log_job_status();

-- Punto de partida para los trabajos que ya existen (una sola vez)
insert into public.job_status_history (job_id, from_status, to_status, changed_by, changed_at, note)
select j.id, null, j.status, null, coalesce(j.created_at, now()), 'Estado al activar el historial'
  from public.jobs j
 where not exists (select 1 from public.job_status_history h where h.job_id = j.id);

-- ---------------------------------------------------------------------
-- 3) Guard: 'cancelado' solo entra o sale por las funciones del flujo
-- ---------------------------------------------------------------------
create or replace function public.guard_job_status()
returns trigger
language plpgsql
security definer
set search_path to 'public'
as $$
begin
  if public.in_job_flow() then
    return new;
  end if;

  if tg_op = 'INSERT' then
    if new.status in ('pendiente_revision', 'finalizado', 'cancelado') then
      raise exception 'Un trabajo nuevo no puede empezar terminado ni cancelado.' using errcode = '42501';
    end if;
    return new;
  end if;

  if new.status is distinct from old.status then
    if new.status in ('pendiente_revision', 'finalizado') then
      raise exception 'Para terminar un trabajo usa "Trabajo terminado" y después "Aprobar".' using errcode = '42501';
    end if;
    if new.status = 'cancelado' or old.status = 'cancelado' then
      raise exception 'Para cancelar o reactivar un trabajo usa los botones de la ficha.' using errcode = '42501';
    end if;
    if old.status in ('pendiente_revision', 'finalizado') then
      raise exception 'Este trabajo está en revisión o finalizado: usa "Aprobar" o "Devolver al encargado".' using errcode = '42501';
    end if;
  end if;

  if old.status in ('pendiente_revision', 'finalizado')
     and (new.duration_value is distinct from old.duration_value
       or new.duration_unit  is distinct from old.duration_unit
       or new.total_cost     is distinct from old.total_cost) then
    raise exception 'Los datos de cierre solo se cambian desde la revisión.' using errcode = '42501';
  end if;

  if old.status = 'cancelado' and new.status = 'cancelado'
     and (new.job_date is distinct from old.job_date
       or new.start_time is distinct from old.start_time
       or new.encargado_id is distinct from old.encargado_id) then
    raise exception 'Este trabajo está cancelado: reactívalo antes de cambiarlo.' using errcode = '42501';
  end if;

  return new;
end;
$$;

-- ---------------------------------------------------------------------
-- 4) cancelar_trabajo / reactivar_trabajo
-- ---------------------------------------------------------------------
create or replace function public.cancelar_trabajo(p_job uuid, p_reason text)
returns public.jobs
language plpgsql
security definer
set search_path to 'public'
as $$
declare
  v_me uuid := auth.uid();
  j public.jobs;
  v_reason text := nullif(btrim(coalesce(p_reason, '')), '');
begin
  if not public.is_staff() then
    raise exception 'Solo la secretaría o el administrador pueden cancelar trabajos.' using errcode = '42501';
  end if;
  if v_reason is null or length(v_reason) < 3 then
    raise exception 'Escribe el motivo de la cancelación.' using errcode = '22023';
  end if;

  select * into j from public.jobs where id = p_job for update;
  if not found then
    raise exception 'Trabajo no encontrado.' using errcode = 'P0002';
  end if;
  if j.status not in ('pendiente', 'confirmado', 'en_curso', 'pendiente_revision') then
    raise exception 'Este trabajo no se puede cancelar (estado: %).', replace(j.status, '_', ' ')
      using errcode = '40001';
  end if;

  perform set_config('tramo.job_flow', 'on', true);

  -- Un trabajo cancelado no reparte horas
  delete from public.job_participants where job_id = p_job;

  update public.jobs
     set status        = 'cancelado',
         cancel_reason = left(v_reason, 500),
         cancelled_by  = v_me,
         cancelled_at  = now()
   where id = p_job
  returning * into j;

  insert into public.audit_log (actor_id, action, entity, entity_id, details)
  values (v_me, 'job_cancelled', 'jobs', p_job::text, jsonb_build_object('reason', j.cancel_reason));

  if j.encargado_id is not null then
    perform public.notify(
      j.encargado_id, 'job_cancelled', 'Trabajo cancelado',
      public.job_summary(j) || ' · motivo: ' || j.cancel_reason,
      jsonb_build_object('job_id', p_job, 'route', '/employee/trabajos'),
      'job_cancelled:' || p_job || ':' || extract(epoch from now())::bigint);
  end if;

  perform public.notify_roles(
    array['admin', 'secretaria'], 'job_cancelled', 'Trabajo cancelado',
    public.job_summary(j) || ' · cancelado por ' || public.actor_name() || ' · ' || j.cancel_reason,
    jsonb_build_object('job_id', p_job), 'job_cancelled_staff:' || p_job || ':' || extract(epoch from now())::bigint,
    '/trabajos');

  return j;
end;
$$;

create or replace function public.reactivar_trabajo(p_job uuid)
returns public.jobs
language plpgsql
security definer
set search_path to 'public'
as $$
declare
  v_me uuid := auth.uid();
  j public.jobs;
begin
  if not public.is_staff() then
    raise exception 'Solo la secretaría o el administrador pueden reactivar trabajos.' using errcode = '42501';
  end if;

  select * into j from public.jobs where id = p_job for update;
  if not found then
    raise exception 'Trabajo no encontrado.' using errcode = 'P0002';
  end if;
  if j.status <> 'cancelado' then
    raise exception 'Solo se pueden reactivar trabajos cancelados.' using errcode = '40001';
  end if;

  perform set_config('tramo.job_flow', 'on', true);

  -- require_job_encargado comprueba que el encargado siga activo
  update public.jobs
     set status = 'confirmado', cancel_reason = null, cancelled_by = null, cancelled_at = null
   where id = p_job
  returning * into j;

  insert into public.audit_log (actor_id, action, entity, entity_id, details)
  values (v_me, 'job_reactivated', 'jobs', p_job::text, '{}'::jsonb);

  if j.encargado_id is not null then
    perform public.notify(
      j.encargado_id, 'job_assigned', 'Trabajo reactivado',
      public.job_summary(j) || ' · vuelve a estar confirmado y eres el encargado.',
      jsonb_build_object('job_id', p_job, 'route', '/employee/trabajos'),
      'job_reactivated:' || p_job || ':' || extract(epoch from now())::bigint);
  end if;

  return j;
end;
$$;

revoke all on function public.cancelar_trabajo(uuid, text) from public, anon;
revoke all on function public.reactivar_trabajo(uuid) from public, anon;
grant execute on function public.cancelar_trabajo(uuid, text) to authenticated;
grant execute on function public.reactivar_trabajo(uuid) to authenticated;

-- ---------------------------------------------------------------------
-- 5) Avisos: la cancelación y la reactivación ya avisan desde sus funciones
-- ---------------------------------------------------------------------
create or replace function public.notify_job_change()
returns trigger
language plpgsql
security definer
set search_path to 'public'
as $$
declare
  v_changes text[] := '{}';
  v_data jsonb;
begin
  if tg_op = 'INSERT' then
    perform public.notify_roles(
      array['admin'], 'job_created', 'Nuevo trabajo',
      public.job_summary(new),
      jsonb_build_object('job_id', new.id), 'job_created:' || new.id, '/trabajos');
    if new.encargado_id is not null then
      perform public.notify(
        new.encargado_id, 'job_assigned', 'Tienes un trabajo nuevo',
        public.job_summary(new) || ' · eres el encargado.',
        jsonb_build_object('job_id', new.id, 'route', '/employee/trabajos'),
        'job_assigned:' || new.id || ':' || new.encargado_id);
    end if;
    return new;
  end if;

  if tg_op = 'DELETE' then
    perform public.notify_roles(
      array['admin'], 'job_deleted', 'Trabajo eliminado',
      public.job_summary(old) || ' ha sido eliminado.',
      jsonb_build_object('job_id', old.id), 'job_deleted:' || old.id, '/trabajos');
    if old.encargado_id is not null and old.status not in ('finalizado', 'cancelado') then
      perform public.notify(
        old.encargado_id, 'job_deleted', 'Trabajo eliminado',
        public.job_summary(old) || ' ha sido eliminado.',
        jsonb_build_object('job_id', old.id, 'route', '/employee/trabajos'),
        'job_deleted:' || old.id || ':' || old.encargado_id);
    end if;
    return old;
  end if;

  v_data := jsonb_build_object('job_id', new.id);

  if new.status = 'finalizado' and old.status is distinct from 'finalizado' then
    perform public.notify_roles(
      array['secretaria', 'admin'], 'job_finished', 'Trabajo finalizado',
      public.job_summary(new) || ' · aprobado por ' || public.actor_name()
        || coalesce(' · ' || public.fmt_eur(new.total_cost), ''),
      v_data, 'job_finished:' || new.id, '/trabajos');
    return new;
  end if;

  -- Cierre, devolución, cancelación y reactivación: avisan sus funciones.
  if new.status is distinct from old.status
     and (new.status in ('pendiente_revision', 'cancelado')
          or old.status in ('pendiente_revision', 'cancelado')) then
    return new;
  end if;

  -- Un trabajo cancelado no genera avisos de cambios
  if new.status = 'cancelado' then
    return new;
  end if;

  if new.job_date is distinct from old.job_date or new.start_time is distinct from old.start_time then
    v_changes := v_changes || 'fecha u hora';
  end if;
  if new.pickup_point is distinct from old.pickup_point or new.dropoff_point is distinct from old.dropoff_point
     or new.work_point is distinct from old.work_point then
    v_changes := v_changes || 'dirección';
  end if;
  if new.client_name is distinct from old.client_name or new.client_phone is distinct from old.client_phone then
    v_changes := v_changes || 'cliente';
  end if;
  if new.job_type is distinct from old.job_type then
    v_changes := v_changes || 'tipo de trabajo';
  end if;
  if new.details is distinct from old.details then
    v_changes := v_changes || 'detalles';
  end if;
  if new.price_type is distinct from old.price_type or new.price_amount is distinct from old.price_amount then
    v_changes := v_changes || 'precio';
  end if;
  if new.status is distinct from old.status then
    v_changes := v_changes || ('estado: ' || replace(new.status, '_', ' '));
  end if;

  if new.encargado_id is distinct from old.encargado_id then
    if new.encargado_id is not null then
      perform public.notify(
        new.encargado_id, 'job_assigned', 'Te han asignado un trabajo',
        public.job_summary(new) || ' · eres el encargado.',
        v_data || jsonb_build_object('route', '/employee/trabajos'),
        'job_assigned:' || new.id || ':' || new.encargado_id);
    end if;
    if old.encargado_id is not null then
      perform public.notify(
        old.encargado_id, 'job_unassigned', 'Ya no eres el encargado',
        public.job_summary(new) || ' se ha asignado a otra persona.',
        v_data || jsonb_build_object('route', '/employee/trabajos'),
        'job_unassigned:' || new.id || ':' || old.encargado_id || ':' || extract(epoch from now())::bigint);
    end if;
  elsif array_length(v_changes, 1) > 0 and new.encargado_id is not null then
    perform public.notify(
      new.encargado_id, 'job_updated', 'Trabajo modificado',
      public.job_summary(new) || ' · cambios: ' || array_to_string(v_changes, ', '),
      v_data || jsonb_build_object('route', '/employee/trabajos'),
      'job_updated:' || new.id || ':' || extract(epoch from coalesce(new.updated_at, now()))::bigint);
  end if;

  return new;
end;
$$;

-- ---------------------------------------------------------------------
-- 6) Panel del encargado: devuelve también el motivo de cancelación
-- ---------------------------------------------------------------------
drop function if exists public.encargado_trabajos(integer, integer);

create function public.encargado_trabajos(p_year integer, p_month integer)
returns table(id uuid, job_type text, client_name text, client_phone text, address_info text,
              job_date date, start_time time without time zone, status text, encargado_id uuid,
              encargado_name text, is_mine boolean, my_hours numeric, return_reason text,
              duration_unit text, duration_value numeric, completion_date date,
              completion_time time without time zone, closed_at timestamp with time zone,
              price_type text, price_amount numeric, closed_price numeric, photo_count integer,
              pickup_point text, dropoff_point text, work_point text, details text,
              cancel_reason text)
language sql
stable security definer
set search_path to 'public'
as $$
  select j.id,
         j.job_type,
         j.client_name,
         j.client_phone,
         case when j.job_type = 'mudanza'
              then coalesce(j.pickup_point, '') || ' → ' || coalesce(j.dropoff_point, '')
              else j.work_point end,
         j.job_date,
         j.start_time,
         j.status,
         j.encargado_id,
         e.full_name,
         coalesce(j.encargado_id = auth.uid(), false),
         me.hours_or_days,
         j.return_reason,
         j.duration_unit,
         j.duration_value,
         j.completion_date,
         j.completion_time,
         j.closed_at,
         case when j.encargado_id = auth.uid() then j.price_type end,
         case when j.encargado_id = auth.uid() then j.price_amount end,
         case when j.encargado_id = auth.uid() then j.closed_price end,
         (select count(*)::int from public.job_photos ph where ph.job_id = j.id),
         j.pickup_point,
         j.dropoff_point,
         j.work_point,
         j.details,
         j.cancel_reason
    from public.jobs j
    left join public.profiles e on e.id = j.encargado_id
    left join public.job_participants me on me.job_id = j.id and me.employee_id = auth.uid()
   where public.my_role() = 'encargado'
     and public.is_active_member()
     and p_month between 1 and 12
     and j.job_date >= make_date(p_year, p_month, 1)
     and j.job_date < (make_date(p_year, p_month, 1) + interval '1 month')::date
     and (j.encargado_id = auth.uid()
          or (me.employee_id is not null and j.status = 'finalizado'))
   order by j.job_date, j.start_time;
$$;

revoke all on function public.encargado_trabajos(integer, integer) from public, anon;
grant execute on function public.encargado_trabajos(integer, integer) to authenticated;

commit;
