-- À exécuter une fois dans Supabase > SQL Editor pour activer les profils.
alter table public.messages add column if not exists author text not null default 'Anonymous';
alter table public.messages add column if not exists avatar text;
