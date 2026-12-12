-- ============================================================
-- Migración 002 — Sesiones abiertas, límite por IP, idioma y avatares
-- Ejecutar en: Supabase Dashboard → SQL Editor → New query
-- ============================================================

-- 1. Permitir sesiones públicas sin cuenta en app_users
alter table public.sessions
  alter column owner_id drop not null;

-- 2. Hash de IP del creador para límite de 5 sesiones por IP por hora
alter table public.sessions
  add column if not exists created_ip_hash text;

create index if not exists sessions_created_ip_created_at_idx
  on public.sessions (created_ip_hash, created_at desc);

-- 3. Idioma de la sesión (el invitado arranca en el idioma del anfitrión)
alter table public.sessions
  add column if not exists language text not null default 'es';

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'sessions_language_check'
  ) then
    alter table public.sessions
      add constraint sessions_language_check
      check (language in ('es', 'en'));
  end if;
end $$;

-- 4. Avatar elegido por el invitado en cada canción de la cola
alter table public.queue_items
  add column if not exists avatar_id text;
