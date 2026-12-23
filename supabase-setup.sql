create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  text text not null default '' check (char_length(text) <= 4000),
  images text[] not null default '{}',
  created_at timestamptz not null default now(),
  check (char_length(text) > 0 or cardinality(images) > 0)
);
alter table public.messages enable row level security;
grant usage on schema public to anon;
grant select, insert on public.messages to anon;
create policy "Lecture publique des messages" on public.messages for select to anon using (true);
create policy "Envoi public de messages" on public.messages for insert to anon with check (char_length(text) <= 4000 and cardinality(images) <= 4);
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values ('chat-images', 'chat-images', true, 5242880, array['image/jpeg', 'image/png', 'image/gif', 'image/webp']) on conflict (id) do nothing;
create policy "Envoi public d’images de chat" on storage.objects for insert to anon with check (bucket_id = 'chat-images');
alter publication supabase_realtime add table public.messages;

-- À exécuter pour ajouter les profils à un projet déjà créé.
alter table public.messages add column if not exists author text not null default 'Anonymous';
alter table public.messages add column if not exists avatar text;
