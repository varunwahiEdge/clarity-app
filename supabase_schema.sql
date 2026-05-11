-- ── QUESTIONS TABLE ──────────────────────────────────────────
create table if not exists public.questions (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users(id) on delete cascade,
  section     text not null,
  text        text not null,
  weight      integer not null default 2,
  sort_order  integer not null default 0,
  created_at  timestamptz default now()
);

alter table public.questions enable row level security;

create policy "Users manage own questions"
  on public.questions
  for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- ── LOGS TABLE ────────────────────────────────────────────────
create table if not exists public.logs (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users(id) on delete cascade,
  date        date not null,
  question_id uuid not null references public.questions(id) on delete cascade,
  answer      boolean,
  created_at  timestamptz default now(),
  unique (user_id, date, question_id)
);

alter table public.logs enable row level security;

create policy "Users manage own logs"
  on public.logs
  for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- ── INDEXES ───────────────────────────────────────────────────
create index if not exists logs_user_date on public.logs (user_id, date);
create index if not exists questions_user on public.questions (user_id, sort_order);
