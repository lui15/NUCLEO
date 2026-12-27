-- Widget mediano nuevo (Luis, 27-12-2026): aviso de NOCA, total, por pagar y por cobrar «tantos de tantos».
-- Solo lee. No crea tablas ni cambia datos. La función de abajo no se puede llamar desde fuera:
-- la usa cos_widget_resumen, que ya comprueba la clave propia del widget.
create or replace function public.cos_widget_extra()
returns jsonb
language plpgsql
stable
security definer
set search_path to ''
as $function$
declare
  v_hoy date := (now() at time zone 'Europe/Madrid')::date;
  v_m text := to_char((now() at time zone 'Europe/Madrid')::date, 'YYYY-MM');
  v_pag jsonb; v_nom boolean; v_total numeric; v_int numeric; v_noca jsonb; v_visto timestamptz; v_q jsonb;
  v_pf int; v_pn int; v_cf int; v_cn int; v_primero timestamptz; v_rec public.fin_caja; v_emp numeric; v_banco numeric;
begin
  select coalesce(pagados, '{}'::jsonb), nomina is not null into v_pag, v_nom from public.fin_meses where mes = v_m;
  v_pag := coalesce(v_pag, '{}'::jsonb);
  select casa_total, coalesce(casa_internet, 0) into v_total, v_int from public.fin_config limit 1;

  -- Por pagar: los mismos recibos que la lista del mes (comida y ocio son presupuesto, no recibos)
  select count(*) filter (where not x.ok), count(*) into v_pf, v_pn from (
    select coalesce(jsonb_typeof(v_pag -> (f.id::text)) = 'number', false) ok from public.fin_fijos f
     where f.activo and f.sentido is distinct from 'ingreso' and f.id::text not in ('comida', 'ocio')
       and (coalesce(jsonb_typeof(v_pag -> (f.id::text)) = 'number', false)
         or ((f.desde is null or left(f.desde::text, 7) <= v_m) and (f.hasta is null or left(f.hasta::text, 7) >= v_m)
           and (f.periodicidad is distinct from 'anual' or left(f.proxima_fecha::text, 7) = v_m)))
    union all
    select coalesce(m.hecho, false) from public.fin_movs m
     where m.tipo = 'extra' and m.sub = 'Gasto variable' and (m.mes = v_m or (m.hecho is not true and m.mes < v_m))
  ) x;

  -- Por cobrar: cada cosa cuenta una vez (nómina, casa, quien te debe, ingresos fijos y trabajos terminados sin cobrar)
  with ade as (
    select lower(btrim(translate(coalesce(b.categoria, ''), 'áéíóúüñÁÉÍÓÚÜÑ', 'aeiouunAEIOUUN'))) q, sum(-b.importe) s
      from public.fin_banco_movs b where b.destino = 'adelanto' and coalesce(b.categoria, '') not like 'debo-%' group by 1
  ), dev as (
    select lower(btrim(translate(substr(m.concepto, 15), 'áéíóúüñÁÉÍÓÚÜÑ', 'aeiouunAEIOUUN'))) q, sum(case when m.tipo = 'extra' then m.monto else -m.monto end) s
      from public.fin_movs m where m.deuda_id is null and m.sub = 'Traspaso' and m.hecho is distinct from false and m.concepto like 'Devolución de %' group by 1
  ), cob as (
    select c.job_id, sum(c.importe) s, bool_or(c.cuenta <> 'previo' and left(c.fecha::text, 7) = v_m) este
      from public.fin_caja c where c.clase = 'cobro' and c.job_id is not null group by 1
  )
  select count(*) filter (where not x.ok), count(*) into v_cf, v_cn from (
    select coalesce(v_nom, false) ok
    union all
    select v_total - coalesce((select f.monto from public.fin_fijos f where f.id::text = 'casa' and f.activo), 0) + v_int
      - coalesce((select sum(b.importe) from public.fin_banco_movs b where b.destino = 'casa' and b.importe > 0
          -- lo que llega desde el día 25 cuenta para el mes siguiente
          and to_char(b.fecha + (case when extract(day from b.fecha) >= 25 then 10 else 0 end), 'YYYY-MM') = v_m), 0) <= 0
     where v_total > 0
    union all
    select false from ade left join dev using (q) where ade.s + coalesce(dev.s, 0) > 0.009
    union all
    select d.total - c.s <= 0 from public.fin_deudas d
      cross join lateral (select coalesce(sum(m.monto), 0) s, coalesce(bool_or(m.mes = v_m), false) este from public.fin_movs m where m.tipo = 'cobro' and m.deuda_id = d.id) c
     where d.id::text not like 'debo-%' and (d.total - c.s > 0 or c.este)
    union all
    select coalesce(jsonb_typeof(v_pag -> (f.id::text)) = 'number', false) from public.fin_fijos f
     where f.activo and f.sentido = 'ingreso'
       and (coalesce(jsonb_typeof(v_pag -> (f.id::text)) = 'number', false)
         or ((f.desde is null or left(f.desde::text, 7) <= v_m) and (f.hasta is null or left(f.hasta::text, 7) >= v_m)
           and (f.periodicidad is distinct from 'anual' or left(f.proxima_fecha::text, 7) = v_m)))
    union all
    select false from public.fin_movs m where m.tipo = 'variable' and m.hecho is not true and m.mes <= v_m
    union all
    select j.t - coalesce(cob.s, 0) <= 0.009 from (select id, coalesce(closed_price, case when price_type = 'fijo' then price_amount end, total_cost, 0) t from public.jobs where status = 'finalizado') j
      left join cob on cob.job_id = j.id where j.t - coalesce(cob.s, 0) > 0.009 or cob.este
  ) x;

  -- Efectivo de la empresa: último recuento + lo que entra − lo que sale (comun/caja.js)
  select min(creado) into v_primero from public.fin_caja where clase = 'recuento';
  select * into v_rec from public.fin_caja where clase = 'recuento' order by creado desc limit 1;
  if v_rec.creado is null then
    select efectivo_empresa into v_emp from public.fin_config limit 1;
  else
    select v_rec.importe
      + coalesce((select sum(case when c.clase in ('cobro', 'entrada') then c.importe else -c.importe end) from public.fin_caja c
          where c.clase in ('cobro', 'entrada', 'salida', 'pago_tarjeta') and c.cuenta = 'Efectivo' and c.creado > v_rec.creado), 0)
      - coalesce((select sum(e.amount) from public.expenses e
          left join lateral (select g.cuenta from public.fin_caja g where g.clase = 'gasto' and g.expense_id = e.id order by g.creado desc limit 1) g on true
          where e.created_at > v_rec.creado and coalesce(g.cuenta, case when e.description ~* 'tarjeta|bizum|transferencia' then 'Otra' else 'Efectivo' end) = 'Efectivo'), 0)
      into v_emp;
  end if;
  -- Lo que la empresa ha movido en un banco después de su último extracto
  select coalesce(sum(t.v), 0) into v_banco from (values ('Santander'), ('Imagin'), ('BBVA')) b(k)
    left join lateral (select i.created_at c from public.fin_banco_importes i where i.banco = b.k order by i.created_at desc limit 1) u on true
    cross join lateral (
      select coalesce((select sum(case when c.clase in ('cobro', 'entrada') then c.importe else -c.importe end) from public.fin_caja c
          where c.clase in ('cobro', 'entrada', 'salida', 'pago_tarjeta') and c.cuenta = b.k and c.creado > greatest(v_primero, coalesce(u.c, v_primero))), 0)
        - coalesce((select sum(e.amount) from public.expenses e join public.fin_caja g on g.clase = 'gasto' and g.expense_id = e.id and g.cuenta = b.k
          where e.created_at > greatest(v_primero, coalesce(u.c, v_primero))), 0) v
    ) t;

  -- NOCA: lo primero que espera a Luis y cuántas cosas son
  select estado -> 'noca', visto_at into v_noca, v_visto from public.cos_pc_estado where id = 'laptop';
  v_q := case when jsonb_typeof(v_noca -> 'preguntas') = 'array' then v_noca -> 'preguntas' else '[]'::jsonb end;
  if jsonb_array_length(v_q) = 0 and jsonb_typeof(v_noca -> 'pregunta') = 'object' then v_q := jsonb_build_array(v_noca -> 'pregunta'); end if;

  return jsonb_build_object(
    'pagar', jsonb_build_object('faltan', v_pf, 'de', v_pn),
    'cobrar', jsonb_build_object('faltan', v_cf, 'de', v_cn),
    'empresa_caja', round(coalesce(v_emp, 0) + v_banco, 2),
    'noca', jsonb_build_object('n', jsonb_array_length(v_q), 'tipo', v_q -> 0 ->> 'tipo', 'cliente', v_q -> 0 ->> 'cliente',
      'ruta', coalesce((select d ->> 1 from jsonb_array_elements(case when jsonb_typeof(v_q -> 0 -> 'datos') = 'array' then v_q -> 0 -> 'datos' else '[]'::jsonb end) d where d ->> 0 = 'lugar' limit 1), v_q -> 0 ->> 'lugar'),
      'activa', coalesce((v_noca ->> 'sola')::boolean, false), 'conectada', coalesce(v_visto > now() - interval '10 minutes', false)));
end $function$;

revoke all on function public.cos_widget_extra() from public, anon, authenticated;

-- cos_widget_resumen sigue igual; solo añade lo de arriba. Si algo fallara, el widget sale con lo de siempre.
do $do$
declare d text; n text;
begin
  select pg_get_functiondef('public.cos_widget_resumen(text)'::regprocedure) into d;
  if position('cos_widget_extra' in d) > 0 then return; end if;
  n := regexp_replace(d, E'\\n  return r;\\nend \\$function\\$', E'\n  begin\n    r := (r::jsonb || public.cos_widget_extra())::json;\n  exception when others then raise warning ''widget: %'', sqlerrm;\n  end;\n  return r;\nend $function$');
  if n = d then raise exception 'No encuentro dónde añadirlo'; end if;
  execute n;
end $do$;
