-- Messages from the contact form, the words on the site with drafts and history, the CV file, and who may open /admin.
create table public.messages (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  topic text not null check (topic in ('Job opportunity', 'Project enquiry', 'General enquiry')),
  name text not null check (char_length(name) between 1 and 100),
  email text not null check (char_length(email) between 3 and 200),
  company text not null default '' check (char_length(company) <= 120),
  message text not null check (char_length(message) between 1 and 4000),
  read boolean not null default false,
  archived boolean not null default false
);
create index messages_created_at on public.messages (created_at desc);

-- At most 3 messages from one address and 20 in total every ten minutes, counted one at a time so many at once cannot slip through.
create function public.messages_limit() returns trigger
language plpgsql set search_path = ''
as $$
begin
  perform pg_catalog.pg_advisory_xact_lock(7203911);
  new.created_at := pg_catalog.clock_timestamp();
  if (select count(*) from public.messages where created_at > pg_catalog.now() - interval '10 minutes') >= 20
    or (select count(*) from public.messages where created_at > pg_catalog.now() - interval '10 minutes' and lower(email) = lower(new.email)) >= 3 then
    raise exception 'slow down' using errcode = 'PT429';
  end if;
  return new;
end $$;
revoke execute on function public.messages_limit() from public, anon, authenticated;
create trigger messages_limit before insert on public.messages for each row execute function public.messages_limit();

-- What visitors see. Empty means the original site.
create table public.settings (
  id int primary key default 1 check (id = 1),
  content jsonb not null default '{}' check (jsonb_typeof(content) = 'object' and char_length(content::text) <= 60000)
);
insert into public.settings (id) values (1);

-- What is being edited, and every change. Only admins can see these.
create table public.drafts (
  id int primary key default 1 check (id = 1),
  version int not null default 1, -- goes up with every save, so two open tabs cannot overwrite each other
  content jsonb check (content is null or (jsonb_typeof(content) = 'object' and char_length(content::text) <= 60000))
);
insert into public.drafts (id) values (1);
create table public.history (
  id uuid primary key,
  at timestamptz not null default now(),
  what text not null check (char_length(what) between 1 and 200),
  state text not null check (state in ('Draft', 'Live', 'Undone')),
  before jsonb not null check (char_length(before::text) <= 60000),
  after jsonb not null check (char_length(after::text) <= 60000)
);
create index history_at on public.history (at desc);

create table public.admins (user_id uuid primary key references auth.users (id) on delete cascade);

create function public.is_admin() returns boolean
language sql stable security definer set search_path = ''
-- Needs both the password and the code from the authenticator app (aal2).
as $$ select coalesce((select auth.jwt()) ->> 'aal', '') = 'aal2' and exists (select 1 from public.admins where user_id = (select auth.uid())) $$;

alter table public.messages enable row level security;
alter table public.settings enable row level security;
alter table public.drafts enable row level security;
alter table public.history enable row level security;
alter table public.admins enable row level security;

create policy "admins read messages" on public.messages for select to authenticated using ((select public.is_admin()));
create policy "admins change messages" on public.messages for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "admins delete messages" on public.messages for delete to authenticated using ((select public.is_admin()));
create policy "anyone reads the site" on public.settings for select to anon, authenticated using (true);
create policy "admins publish" on public.settings for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "admins read the draft" on public.drafts for select to authenticated using ((select public.is_admin()));
create policy "admins change the draft" on public.drafts for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "admins use history" on public.history for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));

-- Saves the draft, the live site and the history together, or not at all. It runs with the rights of the person signed in, so the rules above decide.
create function public.save_site(p_version int, p_draft jsonb default null, p_live jsonb default null, p_entries jsonb default '[]', p_drop uuid[] default '{}') returns int
language plpgsql security invoker set search_path = ''
as $$
declare v int;
begin
  update public.drafts set version = version + 1, content = coalesce(nullif(p_draft, 'null'::jsonb), content) where id = 1 and version = p_version returning version into v;
  if v is null then raise exception 'changed elsewhere' using errcode = 'PT409'; end if;
  if nullif(p_live, 'null'::jsonb) is not null then
    update public.settings set content = p_live where id = 1;
    if not found then raise exception 'not saved'; end if;
  end if;
  insert into public.history as h (id, at, what, state, before, after)
    select x.id, x.at, x.what, x.state, x.before, x.after from jsonb_to_recordset(coalesce(p_entries, '[]')) as x(id uuid, at timestamptz, what text, state text, before jsonb, after jsonb)
    on conflict (id) do update set at = excluded.at, what = excluded.what, state = excluded.state, before = excluded.before, after = excluded.after;
  delete from public.history where id = any(p_drop);
  return v;
end $$;

-- Only what the site needs. Visitors can never read or write messages directly.
revoke all on public.messages, public.settings, public.drafts, public.history, public.admins from anon, authenticated;
grant select on public.settings to anon, authenticated;
grant update (content) on public.settings to authenticated;
grant select on public.drafts to authenticated;
grant update (content, version) on public.drafts to authenticated;
grant select, insert, update, delete on public.history to authenticated;
grant select, delete on public.messages to authenticated;
grant update (read, archived) on public.messages to authenticated;
grant select, insert on public.messages to service_role;
revoke execute on function public.is_admin() from public, anon;
grant execute on function public.is_admin() to authenticated;
revoke execute on function public.save_site(int, jsonb, jsonb, jsonb, uuid[]) from public, anon;
grant execute on function public.save_site(int, jsonb, jsonb, jsonb, uuid[]) to authenticated;

-- The CV: a public folder that takes PDF files up to 5 MB, from admins only.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values ('site', 'site', true, 5242880, array['application/pdf']);
create policy "admins see files" on storage.objects for select to authenticated using (bucket_id = 'site' and (select public.is_admin()));
create policy "admins delete files" on storage.objects for delete to authenticated using (bucket_id = 'site' and (select public.is_admin()));
create policy "admins add files" on storage.objects for insert to authenticated with check (bucket_id = 'site' and (select public.is_admin()));

-- Applications: Tushar's private list of jobs he is applying for. Only admins can see or change it.
create table public.applications (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  company text not null check (char_length(company) <= 120 and char_length(btrim(company)) >= 1),
  role text not null default '' check (char_length(role) <= 120),
  link text not null default '' check (link = '' or (char_length(link) <= 500 and link ~* '^https://[^[:space:]]+$')),
  status text not null default 'Saved' check (status in ('Saved', 'Applied', 'Interview', 'Offer', 'Closed')),
  next_step text not null default '' check (char_length(next_step) <= 200),
  next_date date check (next_date between date '2000-01-01' and date '2100-12-31'),
  notes text not null default '' check (char_length(notes) <= 5000)
);
create index applications_updated_at on public.applications (updated_at desc);

create function public.applications_touch() returns trigger
language plpgsql set search_path = ''
as $$ begin new.updated_at := now(); return new; end $$;
revoke execute on function public.applications_touch() from public, anon, authenticated;
create trigger applications_touch before update on public.applications for each row execute function public.applications_touch();

alter table public.applications enable row level security;
create policy "admins use applications" on public.applications for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
revoke all on public.applications from anon, authenticated;
grant select, insert, update, delete on public.applications to authenticated;

-- How often the site is used. Numbers per day only: nothing about who visited is received or kept here.
create table public.counts (
  day date not null,
  name text not null check (name in ('visit', 'cv', 'contact', 'sent', 'linkedin', 'github', 'project', 'slide_experience', 'slide_projects', 'slide_education', 'slide_skills')),
  n int not null default 0 check (n between 0 and 5000),
  primary key (day, name)
);
alter table public.counts enable row level security;
create policy "admins read counts" on public.counts for select to authenticated using ((select public.is_admin()));
revoke all on public.counts from public, anon, authenticated;
grant select on public.counts to authenticated;

-- The only way to add to a number. Unknown names are ignored, and each name stops at 5000 a day.
create function public.count_event(p_name text) returns void
language plpgsql volatile security definer set search_path = ''
as $$
begin
  if p_name in ('visit', 'cv', 'contact', 'sent', 'linkedin', 'github', 'project', 'slide_experience', 'slide_projects', 'slide_education', 'slide_skills') then
    insert into public.counts as c (day, name, n) values ((now() at time zone 'Europe/Dublin')::date, p_name, 1)
    on conflict (day, name) do update set n = c.n + 1 where c.n < 5000;
  end if;
end $$;
revoke execute on function public.count_event(text) from public;
grant execute on function public.count_event(text) to anon, authenticated;
