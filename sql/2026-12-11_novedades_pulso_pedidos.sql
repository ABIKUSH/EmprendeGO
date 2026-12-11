-- Novedades: la tarjeta "Lo que se pidió esta semana".
--
-- Por qué: el feed decía "Lo que entró esta semana" y mostraba piezas de
-- septiembre a noviembre. Lo que sí se renueva solo todas las semanas son los
-- pedidos de Cotizaciones (11 en los últimos 7 días al 2026-12-11).
--
-- Devuelve SOLO agregados: el total y la cuenta por rubro. Ni un título, ni un
-- nombre, ni un correo, ni un id. `solicitudes` sigue cerrada para anon; esta
-- función es la única puerta y no deja pasar ninguna fila.

create or replace function public.novedades_pulso_pedidos()
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  with semana as (
    select coalesce(nullif(trim(rubro), ''), 'Otro') as rubro
    from public.solicitudes
    where created_at > now() - interval '7 days'
  ), por_rubro as (
    select rubro, count(*)::int as n
    from semana
    where rubro <> 'Otro'
    group by rubro
    order by n desc, rubro
    limit 4
  )
  select jsonb_build_object(
    'total',  (select count(*)::int from semana),
    'rubros', coalesce((select jsonb_agg(jsonb_build_object('rubro', rubro, 'n', n)) from por_rubro), '[]'::jsonb)
  );
$$;

revoke all on function public.novedades_pulso_pedidos() from public;
grant execute on function public.novedades_pulso_pedidos() to anon, authenticated;
notify pgrst, 'reload schema';

-- Para deshacer:
-- drop function if exists public.novedades_pulso_pedidos();
