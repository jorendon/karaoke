-- ============================================================
-- Migración 003 — Geolocalización aproximada y dispositivo en sesiones
-- Ejecutar en: Supabase Dashboard → SQL Editor → New query
-- Nota: nunca se almacena la dirección IP en claro.
-- ============================================================

alter table public.sessions
  add column if not exists geo_country  text,
  add column if not exists geo_region   text,
  add column if not exists geo_city     text,
  add column if not exists device_label text;
