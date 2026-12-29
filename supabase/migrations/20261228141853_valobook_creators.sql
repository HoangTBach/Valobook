-- Mã tác giả vẫn nằm trong private. Chỉ trả ID lineup của chính cộng tác viên.
create function private.vb_owned_lineups() returns setof text
language sql stable security definer set search_path='' as $$
  select a.lineup_id from private.valobook_authors a
  where a.user_id = (select auth.uid())
    and (select private.valobook_identity()->>'role') = 'creator'
$$;
revoke all on function private.vb_owned_lineups() from public, anon;
grant execute on function private.vb_owned_lineups() to authenticated;

create function public.valobook_my_lineups() returns text[]
language sql stable security invoker set search_path='' as $$
  select array(select private.vb_owned_lineups())
$$;
revoke all on function public.valobook_my_lineups() from public, anon;
grant execute on function public.valobook_my_lineups() to authenticated;

-- Lệnh xóa mềm và hoàn tác đều UPDATE và cần đọc được dòng đã xóa.
create policy "Creator reads own trash" on public.lineups for select to authenticated
  using (id in (select private.vb_owned_lineups()));
create policy "Creator manages own lineup" on public.lineups for update to authenticated
  using (id in (select private.vb_owned_lineups()))
  with check (id in (select private.vb_owned_lineups()));

-- Không cho client ghi thẳng vào bảng tài khoản hoặc tự chọn vai trò.
create function private.vb_users(
  operation text, target uuid, display_name text, enabled boolean
) returns jsonb language plpgsql security definer set search_path='' as $$
declare actor uuid := auth.uid();
begin
  if actor is null or private.valobook_admin() is not true then
    raise insufficient_privilege;
  end if;

  if operation = 'list' then
    return (
      select coalesce(jsonb_agg(jsonb_build_object(
        'id',a.user_id, 'role',a.role, 'name',a.display_name, 'email',u.email,
        'enabled',a.enabled,'created',a.created_at,'total',coalesce(s.total,0)
      ) order by (a.role='super_admin') desc, a.created_at desc), '[]'::jsonb)
      from private.valobook_accounts a
      join auth.users u on u.id=a.user_id and u.deleted_at is null
      left join (
        select b.user_id, count(*) total from private.valobook_authors b
        join public.lineups l on l.id=b.lineup_id and l.deleted_at is null group by b.user_id
      ) s on s.user_id=a.user_id
    );
  elsif operation = 'activate' then
    -- Chỉ nhận tài khoản được hàm máy chủ khởi tạo. Không tin user_metadata.
    if target is null or target=actor or not exists(
      select 1 from auth.users u where u.id=target and u.deleted_at is null
        and u.email_confirmed_at is not null and u.is_anonymous is not true
        and u.raw_app_meta_data->>'valobook_provision'='creator'
    ) then raise insufficient_privilege; end if;
    insert into private.valobook_accounts(user_id,role,display_name)
      values(target,'creator',btrim(display_name)) on conflict(user_id) do nothing;
    if not exists(select 1 from private.valobook_accounts a
      where a.user_id=target and a.role='creator' and a.enabled)
    then raise insufficient_privilege; end if;
  elsif operation = 'status' and enabled is not null then
    update private.valobook_accounts a set enabled = $4
      where a.user_id=target and a.role='creator' and a.user_id<>actor;
    if not found then raise insufficient_privilege; end if;
  else
    raise exception 'invalid_operation';
  end if;
  return 'true'::jsonb;
end $$;
revoke all on function private.vb_users(text,uuid,text,boolean) from public,anon;
grant execute on function private.vb_users(text,uuid,text,boolean) to authenticated;

create function public.valobook_users(
  operation text default 'list', target uuid default null, display_name text default null, enabled boolean default null
) returns jsonb language sql security invoker set search_path='' as $$
  select private.vb_users($1,$2,$3,$4)
$$;
revoke all on function public.valobook_users(text,uuid,text,boolean) from public,anon;
grant execute on function public.valobook_users(text,uuid,text,boolean) to authenticated;
