-- Run once in Supabase SQL Editor. Existing messages remain in General.
alter table public.messages add column if not exists room text not null default 'general';
create index if not exists messages_room_created_at_idx on public.messages (room, created_at);
