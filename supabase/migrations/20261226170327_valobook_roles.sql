-- Phân quyền theo mã tài khoản đã xác minh. Không cấp quyền theo email ở lần đăng nhập tiếp theo.
create table private.valobook_accounts (
  user_id uuid primary key references auth.users (id) on delete cascade,
  role text not null check (role in ('super_admin','creator')),
  display_name text not null check (char_length(btrim(display_name)) between 1 and 40),
  avatar text not null default 'jett' check (avatar ~ '^[a-z0-9-]{1,32}$'),
  enabled boolean not null default true,
  created_at timestamptz not null default now()
);
create unique index valobook_one_super_admin on private.valobook_accounts (role)
  where role = 'super_admin';
alter table private.valobook_accounts enable row level security;
revoke all on private.valobook_accounts from public, anon, authenticated;
create policy "No client account changes" on private.valobook_accounts for all to authenticated
  using (false) with check (false);

-- Chỉ chuyển tài khoản đã được cấp phép trước đây. Không tự gán vai trò cho người đăng ký đầu tiên.
insert into private.valobook_accounts(user_id,role,display_name)
select u.id, 'super_admin', 'JIW' from auth.users u
join private.valobook_admins a on a.email = lower(u.email)
where u.email_confirmed_at is not null and u.deleted_at is null
  and u.is_anonymous is not true and (u.banned_until is null or u.banned_until <= now());

do $$
begin
 if exists(select 1 from private.valobook_admins)
    and not exists(select 1 from private.valobook_accounts where role='super_admin')
 then raise exception 'An existing verified administrator is required.'; end if;
end
$$;

-- Chỉ trả hồ sơ của chính phiên đang đăng nhập, không nhận ID hoặc email từ client.
create function private.valobook_identity() returns jsonb
language sql stable security definer set search_path='' as $$
  select jsonb_build_object('role',a.role,'name',a.display_name,'avatar',a.avatar)
  from private.valobook_accounts a
  join auth.users u on u.id = a.user_id
  where a.user_id = (select auth.uid()) and a.enabled
    and u.email_confirmed_at is not null and u.deleted_at is null
    and u.is_anonymous is not true and (u.banned_until is null or u.banned_until <= now())
$$;
revoke all on function private.valobook_identity() from public, anon;
grant execute on function private.valobook_identity() to authenticated;
create function public.valobook_profile() returns jsonb
language sql stable security invoker set search_path='' as $$
  select private.valobook_identity()
$$;
revoke all on function public.valobook_profile() from public, anon;
grant execute on function public.valobook_profile() to authenticated;

-- Giữ tương thích với is_lineup_admin() và các policy RLS hiện tại.
create or replace function private.valobook_admin() returns boolean
language sql stable security invoker set search_path='' as $$
  select coalesce(private.valobook_identity()->>'role' = 'super_admin',false)
$$;
revoke all on function private.valobook_admin() from public, anon;
grant execute on function private.valobook_admin() to authenticated;
comment on table private.valobook_admins is 'Historical bootstrap list only. Permissions now use private.valobook_accounts.user_id.';

-- Lưu tác giả riêng để truy vấn thư viện công khai không trả mã tài khoản.
create table private.valobook_authors (
  lineup_id text primary key references public.lineups(id) on delete cascade,
  user_id uuid references auth.users(id) on delete set null
);
create index valobook_author_user on private.valobook_authors(user_id);
alter table private.valobook_authors enable row level security;
revoke all on private.valobook_authors from public, anon, authenticated;
create policy "No direct author changes" on private.valobook_authors for all to authenticated
  using(false) with check(false);
create function private.valobook_record_author() returns trigger language plpgsql
security definer set search_path='' as $$
declare actor uuid := auth.uid();
begin
  if actor is not null then
    insert into private.valobook_authors(lineup_id,user_id) values(new.id,actor);
  end if;
  return new;
end
$$;
revoke all on function private.valobook_record_author() from public, anon, authenticated;
create trigger valobook_record_author after insert on public.lineups
  for each row execute function private.valobook_record_author();

-- Cộng tác viên được thêm lineup. Quyền sửa, xóa, hoàn tác vẫn dành cho quản trị viên.
create policy "Creator adds lineup" on public.lineups for insert to authenticated
  with check (deleted_at is null and (select private.valobook_identity()->>'role') = 'creator');
create policy "Creator uploads own guides" on storage.objects for insert to authenticated
  with check (bucket_id='lineup-guides' and (select private.valobook_identity()->>'role') = 'creator'
    and (storage.foldername(name))[1]=(select auth.uid())::text
    and storage.extension(name) in ('jpg','png','webp'));
create policy "Creator reads own guides" on storage.objects for select to authenticated
  using (bucket_id='lineup-guides' and (select private.valobook_identity()->>'role')='creator'
    and (storage.foldername(name))[1]=(select auth.uid())::text);
create function private.valobook_unused_upload(path text) returns boolean
language sql stable security definer set search_path='' as $$
  select (select auth.uid()) is not null and split_part(path,'/',1)=(select auth.uid())::text
    and not exists (select 1 from public.lineups l where l.steps @> jsonb_build_array(jsonb_build_object('image',path)))
$$;
revoke all on function private.valobook_unused_upload(text) from public, anon;
grant execute on function private.valobook_unused_upload(text) to authenticated;
create policy "Creator cleans up unused uploads"  on storage.objects for delete to authenticated
  using (bucket_id='lineup-guides' and (select private.valobook_identity()->>'role')='creator'
    and (storage.foldername(name))[1]=(select auth.uid())::text
    and private.valobook_unused_upload(name));
