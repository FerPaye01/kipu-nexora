-- Esquema de Supabase para NEXORA (docs/plan-backend.md, §6.7). Fase 6, opcional.
--
-- Cómo usarlo: en el panel de Supabase, SQL Editor → pegar y ejecutar.
-- Luego, en backend/.env: SESIONES_BACKEND=supabase, SUPABASE_URL y
-- SUPABASE_SECRET_KEY (la clave secreta; nunca en el repo ni en el frontend).

create table sesiones (
  id uuid primary key,
  codigo_retorno text unique,
  datos jsonb not null,               -- Sesion serializada, sin texto libre
  version int not null default 0,
  actualizada_en timestamptz not null default now(),
  vence_en timestamptz not null
);

create table eventos (
  id bigint generated always as identity primary key,
  session_id uuid not null,
  momento timestamptz not null,
  version_banco text not null,
  estado text not null,
  pregunta_id text not null,
  tipo text not null,
  codigos text[] not null default '{}',
  latencia text,
  ruta text,
  num_etiquetas int
);

alter table sesiones enable row level security;
alter table eventos enable row level security;
-- Sin políticas: la clave pública no puede leer ni escribir.
-- Solo el backend, con la clave secreta guardada en .env, accede.

-- Permisos para el backend (rol service_role, el de SUPABASE_SECRET_KEY).
-- Los proyectos nuevos de Supabase no los dan solos a las tablas creadas por SQL:
-- sin esto la API responde 403 "permission denied for table ...".
-- No se da ningún permiso a anon ni a authenticated.
grant usage on schema public to service_role;
grant select, insert, update, delete on public.sesiones to service_role;
grant select, insert on public.eventos to service_role;
grant usage, select on sequence public.eventos_id_seq to service_role;
