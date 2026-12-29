-- Dùng sau migration phân quyền ValoBook. Ảnh trong kho là tài nguyên công khai.
create table public.weapons (
 slug text primary key check (slug ~ '^[a-z0-9][a-z0-9-]{0,47}$'),
 name text not null check (length(btrim(name)) between 1 and 36),
 category text not null check (category in ('Súng ngắn','Tiểu liên','Shotgun','Súng trường','Cận chiến','Súng ngắm','Súng máy')),
 image text not null check (image ~ '^(/images/weapons/[a-z0-9-]+\.(webp|png)|[a-f0-9-]{36}/[a-f0-9-]{36}\.(webp|png|jpg))$'),
 price integer not null check (price between 0 and 99999),
 sort_order integer not null default 100 check (sort_order between 0 and 9999),
 is_active boolean not null default true,
 magazine integer check (magazine between 1 and 999),
 reserve integer check (reserve between 0 and 999),
 fire_rate numeric(7,3) check (fire_rate > 0 and fire_rate <= 999),
 ads_rate numeric(7,3) check (ads_rate > 0 and ads_rate <= 999),
 zoom numeric(6,2) check (zoom >= 1 and zoom <= 99),
 reload numeric(6,2) check (reload > 0 and reload <= 99),
 penetration text check (penetration in ('Thấp','Trung bình','Cao')),
 pellets integer not null default 1 check (pellets between 1 and 99),
 silenced boolean not null default false,
 damage jsonb not null default '[]' check (jsonb_typeof(damage)='array' and jsonb_array_length(damage)<=3 and octet_length(damage::text)<=1024),
 strikes integer[] check (array_ndims(strikes)=1 and cardinality(strikes)=4 and array_position(strikes,null) is null and 0<=all(strikes) and 999>=all(strikes)),
 updated_at timestamptz not null default now(),
 check (case when category='Cận chiến' then damage='[]'::jsonb and strikes is not null else strikes is null end)
);
create unique index weapons_name on public.weapons(lower(btrim(name)));
alter table public.weapons enable row level security;
revoke all on public.weapons from public, anon, authenticated;
grant select on public.weapons to anon, authenticated;
grant insert, update, delete on public.weapons to authenticated;
create policy "Visible weapons" on public.weapons for select to anon using (is_active);
create policy "Weapon catalog" on public.weapons for select to authenticated using (is_active or (select private.valobook_admin()));
create policy "Admin adds weapons" on public.weapons for insert to authenticated with check ((select private.valobook_admin()));
create policy "Admin edits weapons" on public.weapons for update to authenticated using ((select private.valobook_admin())) with check ((select private.valobook_admin()));
create policy "Admin deletes weapons" on public.weapons for delete to authenticated using ((select private.valobook_admin()));

create function private.check_weapon_record() returns trigger language plpgsql security invoker set search_path='' as $$
declare
 r jsonb;
 k text;
 last_m integer := 0;
begin
 if tg_op='UPDATE' then new.slug=old.slug; end if;
 new.name=btrim(new.name);
 new.updated_at=clock_timestamp();
 for r in select value from jsonb_array_elements(new.damage) loop
   foreach k in array array['end','head','body','leg'] loop
     if (jsonb_typeof(r->k)='number' and (r->>k) ~ '^[0-9]{1,3}$') is not true
       then raise exception 'invalid_weapon_damage'; end if;
   end loop;
   if (r->>'end')::int <= last_m then raise exception 'invalid_weapon_distance'; end if;
   last_m=(r->>'end')::int;
 end loop;
 return new;
end $$;
revoke all on function private.check_weapon_record() from public, anon, authenticated;
create trigger weapon_record before insert or update on public.weapons for each row execute function private.check_weapon_record();

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) values
 ('valobook-weapons','valobook-weapons',true,10485760,array['image/png','image/webp','image/jpeg']);
create policy "Admin uploads weapon art" on storage.objects for insert to authenticated
 with check(bucket_id='valobook-weapons' and (select private.valobook_admin()) and (storage.foldername(name))[1]=(select auth.uid())::text);
create policy "Admin lists weapon art" on storage.objects for select to authenticated
 using(bucket_id='valobook-weapons' and (select private.valobook_admin()));
create policy "Admin removes unused weapon art" on storage.objects for delete to authenticated
 using(bucket_id='valobook-weapons' and (select private.valobook_admin()) and not exists
 (select 1 from public.weapons w where w.image=storage.objects.name));

-- Dữ liệu ban đầu: valorant-api.com/v1/weapons và wiki.playvalorant.com/en-us/Weapons.
insert into public.weapons(slug,name,category,image,price,sort_order,magazine,reserve,fire_rate,ads_rate,zoom,reload,penetration,pellets,silenced,damage,strikes) values
('classic','Classic','Súng ngắn','/images/weapons/classic.webp',0,10,12,36,6.75,null,null,1.75,'Thấp',1,false,'[{"end":30,"head":78,"body":26,"leg":22},{"end":50,"head":66,"body":22,"leg":18}]',null),
('shorty','Shorty','Súng ngắn','/images/weapons/shorty.webp',300,20,2,6,3,null,null,1.75,'Thấp',15,false,'[{"end":7,"head":22,"body":11,"leg":9},{"end":15,"head":12,"body":6,"leg":5},{"end":50,"head":6,"body":3,"leg":2}]',null),
('frenzy','Frenzy','Súng ngắn','/images/weapons/frenzy.webp',450,30,15,45,10,null,null,1.5,'Thấp',1,false,'[{"end":20,"head":78,"body":26,"leg":22},{"end":50,"head":63,"body":21,"leg":17}]',null),
('ghost','Ghost','Súng ngắn','/images/weapons/ghost.webp',500,40,13,39,6.75,null,null,1.5,'Trung bình',1,true,'[{"end":30,"head":105,"body":30,"leg":25},{"end":50,"head":87,"body":25,"leg":21}]',null),
('bandit','Bandit','Súng ngắn','/images/weapons/bandit.webp',600,50,8,24,5.1,null,null,1.5,'Trung bình',1,false,'[{"end":10,"head":152,"body":39,"leg":33},{"end":30,"head":128,"body":39,"leg":33},{"end":50,"head":112,"body":34,"leg":28}]',null),
('sheriff','Sheriff','Súng ngắn','/images/weapons/sheriff.webp',800,60,6,24,4,null,null,2.25,'Cao',1,false,'[{"end":30,"head":159,"body":55,"leg":46},{"end":50,"head":145,"body":50,"leg":42}]',null),
('stinger','Stinger','Tiểu liên','/images/weapons/stinger.webp',1100,10,20,60,16,8.471,1.15,2.25,'Thấp',1,false,'[{"end":15,"head":67,"body":27,"leg":22},{"end":50,"head":57,"body":23,"leg":19}]',null),
('spectre','Spectre','Tiểu liên','/images/weapons/spectre.webp',1600,20,30,90,13.333,12.0,1.15,2.25,'Thấp',1,true,'[{"end":15,"head":78,"body":26,"leg":22},{"end":30,"head":66,"body":22,"leg":18},{"end":50,"head":60,"body":20,"leg":17}]',null),
('bucky','Bucky','Shotgun','/images/weapons/bucky.webp',850,10,5,10,1.1,null,null,2.5,'Thấp',15,false,'[{"end":8,"head":34,"body":17,"leg":14},{"end":12,"head":26,"body":13,"leg":11},{"end":50,"head":18,"body":9,"leg":7}]',null),
('judge','Judge','Shotgun','/images/weapons/judge.webp',1850,20,5,15,3.5,null,null,2.2,'Thấp',12,false,'[{"end":10,"head":34,"body":17,"leg":14},{"end":15,"head":20,"body":10,"leg":8},{"end":50,"head":14,"body":7,"leg":5}]',null),
('bulldog','Bulldog','Súng trường','/images/weapons/bulldog.webp',2050,10,24,72,10,6.316,1.25,2.5,'Trung bình',1,false,'[{"end":50,"head":115,"body":35,"leg":29}]',null),
('guardian','Guardian','Súng trường','/images/weapons/guardian.webp',2250,20,12,36,5.25,5.25,1.5,2.5,'Cao',1,false,'[{"end":50,"head":195,"body":65,"leg":48}]',null),
('phantom','Phantom','Súng trường','/images/weapons/phantom.webp',2900,30,30,60,11,9.9,1.25,2.5,'Trung bình',1,true,'[{"end":20,"head":156,"body":39,"leg":33},{"end":50,"head":140,"body":35,"leg":29}]',null),
('vandal','Vandal','Súng trường','/images/weapons/vandal.webp',2900,40,25,50,9.75,8.775,1.25,2.5,'Trung bình',1,false,'[{"end":50,"head":160,"body":40,"leg":34}]',null),
('warden','Warden','Súng trường','/images/weapons/warden.webp',2900,50,18,36,7,7,2,2.5,'Cao',1,false,'[{"end":50,"head":200,"body":50,"leg":42}]',null),
('melee','Melee','Cận chiến','/images/weapons/melee.png',0,10,null,null,null,null,null,null,null,1,false,'[]',array[50, 100, 75, 150]),
('marshal','Marshal','Súng ngắm','/images/weapons/marshal.webp',950,10,5,15,1.5,1.2,3.5,2.5,'Trung bình',1,false,'[{"end":50,"head":202,"body":101,"leg":85}]',null),
('outlaw','Outlaw','Súng ngắm','/images/weapons/outlaw.webp',2400,20,2,10,2.75,2.75,3.5,3.8,'Cao',1,false,'[{"end":50,"head":238,"body":140,"leg":119}]',null),
('operator','Operator','Súng ngắm','/images/weapons/operator.webp',4700,30,5,10,0.6,0.6,2.5,3.7,'Cao',1,false,'[{"end":50,"head":255,"body":150,"leg":120}]',null),
('ares','Ares','Súng máy','/images/weapons/ares.webp',1600,10,50,100,13,13,1.15,3.25,'Cao',1,false,'[{"end":30,"head":75,"body":30,"leg":25},{"end":50,"head":70,"body":28,"leg":23}]',null),
('odin','Odin','Súng máy','/images/weapons/odin.webp',3200,20,100,200,12,15.6,1.15,5,'Cao',1,false,'[{"end":30,"head":95,"body":38,"leg":32},{"end":50,"head":77,"body":31,"leg":26}]',null);
