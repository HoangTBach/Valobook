-- ValoBook • chỉ email đã xác nhận có tên trong danh sách riêng mới được ghi.
create schema if not exists private;
revoke all on schema private from public, anon;
grant usage on schema private to authenticated;
create table private.valobook_admins (
  email text primary key check(email = lower(btrim(email)))
);
alter table private.valobook_admins enable row level security;
revoke all on private.valobook_admins from public, anon, authenticated;
create policy "No direct client access" on private.valobook_admins for all to authenticated
  using (false) with check (false);

-- Hàm chỉ trả về boolean cho UID trong phiên. Không nhận email từ trình duyệt.
create function private.valobook_admin() returns boolean language sql stable
security definer set search_path = '' as $$
  select exists (
    select 1 from auth.users u
    join private.valobook_admins a on a.email = lower(u.email)
    where u.id = (select auth.uid()) and u.email_confirmed_at is not null
      and u.deleted_at is null and (u.banned_until is null or u.banned_until < now())
      and u.is_anonymous is not true
  )
$$;
revoke all on function private.valobook_admin() from public, anon;
grant execute on function private.valobook_admin() to authenticated;

create function public.is_lineup_admin() returns boolean language sql stable
security invoker set search_path = '' as $$ select private.valobook_admin() $$;
revoke all on function public.is_lineup_admin() from public, anon;
grant execute on function public.is_lineup_admin() to authenticated;

create table public.lineups (
  id text primary key default gen_random_uuid()::text check (id ~ '^[a-z0-9-]{1,50}$'),
  slug text not null unique check (slug ~ '^[a-z0-9-]{1,120}$'),
  goal text not null check (char_length(btrim(goal)) between 1 and 120),
  map text not null, "mapSlug" text not null check ("mapSlug" ~ '^[a-z0-9-]{1,40}$'),
  agent text not null, "agentSlug" text not null check ("agentSlug" ~ '^[a-z0-9-]{1,40}$'),
  skill text not null, key text not null check (key in ('Q','E','C','X')),
  side text not null check (side in ('atk','def')),
  site text not null check (site in ('A','B','C','Mid')),
  "fromPos" text not null check (char_length(btrim("fromPos")) between 1 and 60),
  "toPos" text not null check (char_length(btrim("toPos")) between 1 and 60),
  action text not null default 'Đứng bắn' check (char_length(action) between 1 and 50),
  charge smallint check (charge between 0 and 3),
  bounces smallint check (bounces between 0 and 2),
  patch text not null default '13.11' check (char_length(patch) <= 20),
  video text not null default '' check (video='' or (video ~ '^https://' and char_length(video)<=1000)),
  pins jsonb not null default '{}' check (jsonb_typeof(pins)='object' and octet_length(pins::text)<512),
  steps jsonb not null default '[{"text":""},{"text":""},{"text":""}]'
    check (jsonb_typeof(steps)='array' and jsonb_array_length(steps)=3 and octet_length(steps::text)<16384),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);
create index lineups_active_order on public.lineups (created_at desc,id) where deleted_at is null;
create function private.touch_valobook_lineup() returns trigger language plpgsql
security invoker set search_path = '' as $$
begin
  new.updated_at = clock_timestamp();
  new.created_at = old.created_at;
  new.id = old.id;
  new.slug = old.slug;
  return new;
end;
$$;
create trigger touch_valobook_lineup before update on public.lineups
  for each row execute function private.touch_valobook_lineup();

alter table public.lineups enable row level security;
revoke all on public.lineups from public, anon, authenticated;
grant select on public.lineups to anon, authenticated;
grant insert, update on public.lineups to authenticated;
create policy "Read published lineups" on public.lineups for select to anon using (deleted_at is null);
create policy "Read published or manage trash" on public.lineups for select to authenticated
  using (deleted_at is null or (select private.valobook_admin()));
create policy "Admin creates lineup" on public.lineups for insert to authenticated
  with check ((select private.valobook_admin()));
create policy "Admin edits hides or restores" on public.lineups for update to authenticated
  using ((select private.valobook_admin())) with check ((select private.valobook_admin()));

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values ('lineup-guides','lineup-guides',false,10485760,array['image/jpeg','image/png','image/webp']);
create policy "Admin uploads guides" on storage.objects for insert to authenticated
  with check (bucket_id='lineup-guides' and (select private.valobook_admin())
    and (storage.foldername(name))[1]=(select auth.uid())::text
    and storage.extension(name) in ('jpg','png','webp'));
create policy "Admin reads guides" on storage.objects for select to authenticated
  using (bucket_id='lineup-guides' and (select private.valobook_admin()));
create policy "Admin removes guides" on storage.objects for delete to authenticated
  using (bucket_id='lineup-guides' and (select private.valobook_admin()));
