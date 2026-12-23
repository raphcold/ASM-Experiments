-- Run once in Supabase SQL Editor after Google Auth.
alter table public.messages add column if not exists updated_at timestamptz;
grant update, delete on public.messages to authenticated;
create policy "Users can edit their own messages" on public.messages for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "Users can delete their own messages" on public.messages for delete to authenticated using (user_id = auth.uid());

create table if not exists public.reactions (
  message_id uuid not null references public.messages(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  emoji text not null check (emoji in ('👍🏼', '❤️', '😂', '💯', '🔥')),
  created_at timestamptz not null default now(),
  primary key (message_id, user_id, emoji)
);
alter table public.reactions enable row level security;
grant select, insert, delete on public.reactions to authenticated;
create policy "Signed-in users can read reactions" on public.reactions for select to authenticated using (true);
create policy "Users can add their own reactions" on public.reactions for insert to authenticated with check (user_id = auth.uid());
create policy "Users can remove their own reactions" on public.reactions for delete to authenticated using (user_id = auth.uid());
