-- Google sign-in: one row per sign-in, sign-out and account deletion (who, when, from which browser), kept 2 years.
-- owner_hash ties a Supabase auth user to the plans it owns (the rg_owner cookie's HMAC), so "Verimi sil" can delete the account too.
-- IP is stored only as an HMAC (APP_SECRET), never in clear. RLS on, no policies: only the server (secret key) reads or writes.
begin;
create table if not exists public.auth_log (
  id bigint generated always as identity primary key,
  at timestamptz not null default now(),
  user_id uuid not null,
  owner_hash text not null,
  event text not null check (event in ('login', 'signup', 'logout', 'account_deleted')),
  ip_hash text,
  user_agent text
);
create index if not exists auth_log_owner on public.auth_log (owner_hash);
create index if not exists auth_log_user on public.auth_log (user_id, at desc);
alter table public.auth_log enable row level security;
revoke all on public.auth_log from public, anon, authenticated;
commit;
