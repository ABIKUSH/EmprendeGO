-- ============================================================
-- CORREO AL COMPRADOR CUANDO EL PROVEEDOR LE RESPONDE POR EL CHAT (2026-12-10)
--
-- Bitacora + anti-duplicado de api/notificar-mensaje.js -> ?action=mail_chat.
-- Mismo criterio que avisos_chat_wa: adentro hay emails, asi que RLS activada,
-- CERO policies y CERO grants. Solo la ve el service-role.
--
-- "ventana" = bloque de 30 minutos (epoch / 1800). El indice unico
-- (proveedor_id, usuario_email, ventana) es el que agrupa: cinco mensajes del
-- proveedor en el mismo bloque generan UN correo, aunque lleguen juntos. La
-- fila se RESERVA antes de mandar.
--
-- Para deshacer: drop table if exists public.avisos_chat_mail;
-- ============================================================
create table if not exists public.avisos_chat_mail (
  id            uuid primary key default gen_random_uuid(),
  proveedor_id  uuid not null,
  usuario_email text not null,
  ventana       bigint not null,
  estado        text not null default 'reservado',  -- reservado | enviado | fallo
  error         text,
  created_at    timestamptz not null default now()
);

create unique index if not exists avisos_chat_mail_unico
  on public.avisos_chat_mail (proveedor_id, usuario_email, ventana);
create index if not exists avisos_chat_mail_fecha
  on public.avisos_chat_mail (created_at desc);

alter table public.avisos_chat_mail enable row level security;
revoke all on public.avisos_chat_mail from anon, authenticated;

notify pgrst, 'reload schema';
