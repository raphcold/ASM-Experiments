-- Run once in Supabase SQL Editor: require a signed-in user for the chat.
alter table public.messages add column if not exists user_id uuid references auth.users(id) on delete set null;
alter table public.messages enable row level security;
revoke all on public.messages from anon;
drop policy if exists "Lecture publique des messages" on public.messages;
drop policy if exists "Envoi public de messages" on public.messages;
grant usage on schema public to authenticated;
grant select, insert on public.messages to authenticated;
create policy "Signed-in users can read messages" on public.messages for select to authenticated using (true);
create policy "Users can send their own messages" on public.messages for insert to authenticated with check (user_id = auth.uid());

drop policy if exists "Envoi public d’images de chat" on storage.objects;
create policy "Signed-in users can upload chat images" on storage.objects for insert to authenticated with check (bucket_id = 'chat-images');
