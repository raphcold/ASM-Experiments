-- Run once in Supabase SQL Editor after supabase-profiles.sql.
alter table public.profiles add column if not exists bio text not null default '';
alter table public.profiles add column if not exists website text not null default '';
