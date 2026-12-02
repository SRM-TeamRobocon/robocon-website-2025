-- =====================================================================
-- Team Tasks & Points Leaderboard Schema
-- Safe, additive migration. Nothing is dropped or deleted.
-- =====================================================================

begin;

create or replace function public.tasks_set_updated_at()
  returns trigger
  language plpgsql
  security invoker
  set search_path = public
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create table if not exists public.team_tasks (
  id                     uuid        primary key default gen_random_uuid(),
  title                  text        not null check (char_length(trim(title)) between 1 and 160),
  description            text        not null default '' check (char_length(description) <= 4000),
  priority               text        not null default 'medium' check (priority in ('low', 'medium', 'high', 'urgent')),
  points                 integer     not null check (points between 1 and 10000),
  due_at                 timestamptz,
  assignee_member_id     uuid        not null references public.member_accounts(id) on delete cascade,
  assignee_name          text        not null,
  assignee_domain        text        not null,
  created_by_key         text        not null check (char_length(created_by_key) between 3 and 300),
  created_by_member_id   uuid        references public.member_accounts(id) on delete set null,
  created_by_name        text        not null,
  status                 text        not null default 'assigned' check (
                           status in ('assigned', 'in_progress', 'pending_verification', 'changes_requested', 'verified')
                         ),
  progress_percent       integer     not null default 0 check (progress_percent between 0 and 100),
  progress_note          text        not null default '' check (char_length(progress_note) <= 2000),
  proof_url              text        check (proof_url is null or char_length(proof_url) <= 500),
  has_unverified_update  boolean     not null default false,
  submitted_at           timestamptz,
  last_progress_at       timestamptz,
  review_note            text        check (review_note is null or char_length(review_note) <= 2000),
  verified_at            timestamptz,
  verified_by_key        text,
  verified_by_name       text,
  events                 jsonb       not null default '[]'::jsonb check (
                           jsonb_typeof(events) = 'array' and jsonb_array_length(events) <= 500
                         ),
  version                integer     not null default 0 check (version >= 0),
  created_at             timestamptz not null default now(),
  updated_at             timestamptz not null default now()
);

create index if not exists team_tasks_assignee_idx
  on public.team_tasks (assignee_member_id, status, created_at desc);

create index if not exists team_tasks_creator_idx
  on public.team_tasks (created_by_key, status, created_at desc);

create index if not exists team_tasks_verified_idx
  on public.team_tasks (status, assignee_member_id)
  where status = 'verified';

drop trigger if exists team_tasks_updated_at_trg on public.team_tasks;
create trigger team_tasks_updated_at_trg
  before update on public.team_tasks
  for each row execute function public.tasks_set_updated_at();

alter table public.team_tasks enable row level security;
revoke all on public.team_tasks from public, anon, authenticated;
grant select, insert, update, delete on public.team_tasks to service_role;

notify pgrst, 'reload schema';

commit;
