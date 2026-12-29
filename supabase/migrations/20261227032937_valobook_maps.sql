-- Shared positions are distinct from the optional, more precise pins on each lineup.
create table public.maps (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null check(slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and length(slug)<=40),
  name text not null check(length(btrim(name)) between 1 and 50),
  sites text[] not null check(cardinality(sites) between 1 and 4 and sites <@ array['A','B','C','Mid']),
  image text not null check (image ~ '^(/images/maps/[a-z0-9-]+\.webp|[0-9a-f-]+/[0-9a-f-]+\.(png|webp|jpg))$'),
  minimap text not null check (minimap ~ '^(/images/radar/[a-z0-9-]+\.png|[0-9a-f-]+/[0-9a-f-]+\.(png|webp|jpg))$'),
  is_competitive boolean not null default false,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index vb_map_name on public.maps(lower(name));
create table public.map_positions (
  id uuid primary key default gen_random_uuid(),
  map_id uuid not null references public.maps(id) on delete cascade,
  name text not null check(length(btrim(name)) between 1 and 60),
  aliases text[] not null default '{}' check(length(aliases::text)<=300),
  site text not null check (site in ('A','B','C','Mid','Chung')),
  x numeric(6,3) not null check(x between 0 and 100),
  y numeric(6,3) not null check(y between 0 and 100),
  enabled boolean not null default true,
  region jsonb check(region is null or (jsonb_typeof(region)='array' and jsonb_array_length(region) between 3 and 100)),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(map_id,id)
);
create unique index vb_position_name on public.map_positions(map_id,lower(name));
alter table public.maps enable row level security;
alter table public.map_positions enable row level security;
revoke all on public.maps,public.map_positions from public,anon,authenticated;
grant select on public.maps,public.map_positions to anon,authenticated;
grant insert,update,delete on public.maps,public.map_positions to authenticated;
create policy "Visible maps" on public.maps for select to anon using(is_active);
create policy "Account map read" on public.maps for select to authenticated using(is_active or (select private.valobook_admin()));
create policy "Manage maps insert" on public.maps for insert to authenticated with check ((select private.valobook_admin()));
create policy "Manage maps update" on public.maps for update to authenticated
 using ((select private.valobook_admin())) with check ((select private.valobook_admin()));
create policy "Manage maps delete" on public.maps for delete to authenticated using ((select private.valobook_admin()));
create policy "Visible positions" on public.map_positions for select to anon
 using(enabled and map_id in (select id from public.maps where is_active));
create policy "Account positions read" on public.map_positions for select to authenticated
 using((enabled and map_id in (select id from public.maps where is_active)) or (select private.valobook_admin()));
create policy "Manage positions insert" on public.map_positions for insert to authenticated with check ((select private.valobook_admin()));
create policy "Manage positions update" on public.map_positions for update to authenticated
 using ((select private.valobook_admin())) with check ((select private.valobook_admin()));
create policy "Manage positions delete" on public.map_positions for delete to authenticated using ((select private.valobook_admin()));

insert into public.maps(slug,name,sites,is_competitive,image,minimap) values
('abyss','Abyss','{A,B,Mid}',true,'/images/maps/abyss.webp','/images/radar/abyss.png'),
('ascent','Ascent','{A,B,Mid}',false,'/images/maps/ascent.webp','/images/radar/ascent.png'),
('bind','Bind','{A,B}',true,'/images/maps/bind.webp','/images/radar/bind.png'),
('breeze','Breeze','{A,B,Mid}',false,'/images/maps/breeze.webp','/images/radar/breeze.png'),
('corrode','Corrode','{A,B,Mid}',true,'/images/maps/corrode.webp','/images/radar/corrode.png'),
('fracture','Fracture','{A,B,Mid}',false,'/images/maps/fracture.webp','/images/radar/fracture.png'),
('haven','Haven','{A,B,C,Mid}',true,'/images/maps/haven.webp','/images/radar/haven.png'),
('icebox','Icebox','{A,B,Mid}',false,'/images/maps/icebox.webp','/images/radar/icebox.png'),
('lotus','Lotus','{A,B,C,Mid}',true,'/images/maps/lotus.webp','/images/radar/lotus.png'),
('pearl','Pearl','{A,B,Mid}',false,'/images/maps/pearl.webp','/images/radar/pearl.png'),
('split','Split','{A,B,Mid}',false,'/images/maps/split.webp','/images/radar/split.png'),
('summit','Summit','{A,B,Mid}',true,'/images/maps/summit.webp','/images/radar/summit.png'),
('sunset','Sunset','{A,B,Mid}',true,'/images/maps/sunset.webp','/images/radar/sunset.png');

-- Initial editable landmarks, from VALORANT-API /v1/maps callouts.
-- Generator, Truck, Default and nonstandard labels use approximate reference points.
insert into public.map_positions(map_id,name,site,x,y)
select m.id,p.name,p.site,p.x,p.y from (values
('abyss','Atk Spawn','Chung',90.1,42.3),
('abyss','B Site','B',40.5,85.8),
('abyss','A Site','A',48.4,15.2),
('abyss','B Main','B',62.4,86),
('ascent','A Generator','A',32.3,18.6),
('ascent','A Lobby','A',60.3,25.9),
('ascent','B Lobby','B',71.7,66.3),
('ascent','B Site','B',28.5,73.7),
('ascent','A Site','A',35,14.2),
('ascent','B Default','B',29.4,81.4),
('bind','A Short','A',62.4,49.7),
('bind','Def Spawn','Chung',51.7,10.4),
('bind','A Truck','A',71.8,36),
('bind','B Default','B',29.2,31.2),
('breeze','A Lobby','A',70.3,85.1),
('breeze','B Site','B',7,38.2),
('breeze','A Pyramids','A',84.7,46.9),
('breeze','B Elbow','B',26.2,50.6),
('corrode','A Lobby','A',70.8,26.2),
('corrode','B Lobby','B',72,61.7),
('corrode','A Site','A',39.8,25.8),
('corrode','B Tower','B',32.1,74.6),
('fracture','Atk Spawn','Chung',48.3,81.7),
('fracture','B Main','B',14,69),
('fracture','A Default','A',82,52.2),
('fracture','B Default','B',9.3,51.8),
('haven','A Link','A',29,32.4),
('haven','A Site','A',40.2,17),
('haven','C Long','C',65.4,87.4),
('haven','Mid Courtyard','Mid',59,50.6),
('haven','B Default','B',40.1,50.1),
('haven','C Default','C',38.2,81.8),
('icebox','A Belt','A',39.9,82.3),
('icebox','A Screens','A',70,67.2),
('icebox','B Green','B',41,33.7),
('icebox','A Default','A',69.1,76.5),
('icebox','B Default','B',64.6,18),
('lotus','A Link','A',60.5,48.5),
('lotus','A Root','A',69.2,60.1),
('lotus','A Tree','A',85.5,47.5),
('lotus','C Hall','C',14.8,34.9),
('lotus','A Default','A',85.5,38.1),
('lotus','A Main','A',75.4,53.7),
('lotus','B Site','B',50.3,45.9),
('lotus','C Site','C',14.8,43.7),
('pearl','A Art','A',73.1,54.5),
('pearl','B Link','B',46.9,56.5),
('pearl','A Restaurant','A',71,59),
('pearl','B Site','B',24.3,46.4),
('split','A Lobby','A',65,16.6),
('split','B Lobby','B',68.7,79.7),
('split','A Main','A',49.2,20.8),
('split','B Main','B',54.2,86.8),
('summit','A Site','A',91.7,40.3),
('summit','B Main','B',18.6,49.1),
('summit','A Lobby','A',69.4,75.6),
('summit','B Site','B',15.1,33.8),
('sunset','A Link','A',72.4,35.9),
('sunset','B Lobby','B',30.7,75.6),
('sunset','A Site','A',75,42.3),
('sunset','B Default','B',5.9,55.2)
) as p(slug,name,site,x,y) join public.maps m on p.slug=m.slug;

alter table public.lineups
 add column map_id uuid references public.maps(id) on delete restrict,
 add column from_position_id uuid,
 add column to_position_id uuid,
 add foreign key(map_id,from_position_id) references public.map_positions(map_id,id) on delete restrict,
 add foreign key(map_id,to_position_id) references public.map_positions(map_id,id) on delete restrict;
create index vb_from_position on public.lineups(map_id,from_position_id);
create index vb_to_position on public.lineups(map_id,to_position_id);

-- Backfill only the new columns. Keep timestamps and all previously saved pins intact.
alter table public.lineups disable trigger touch_valobook_lineup;
update public.lineups l set map_id=m.id,
 from_position_id=(select p.id from public.map_positions p where p.map_id=m.id and lower(p.name)=lower(btrim(l."fromPos"))),
 to_position_id=(select p.id from public.map_positions p where p.map_id=m.id and lower(p.name)=lower(btrim(l."toPos")))
 from public.maps m where l."mapSlug"=m.slug;
alter table public.lineups enable trigger touch_valobook_lineup;

-- Resolve names server-side for old clients and for new free-text entries.
create function private.vb_link_map() returns trigger language plpgsql security invoker set search_path='' as $$
declare m public.maps%rowtype;
begin
 select * into m from public.maps where slug=new."mapSlug";
 if not found then raise exception 'unknown_map'; end if;
 new.map_id=m.id;
 new.map=m.name;
 new.from_position_id=(select id from public.map_positions where map_id=m.id and lower(name)=lower(btrim(new."fromPos")));
 new.to_position_id=(select id from public.map_positions where map_id=m.id and lower(name)=lower(btrim(new."toPos")));
 return new;
end $$;
revoke execute on function private.vb_link_map() from public,anon,authenticated;
create trigger vb_link_map before insert or update of "mapSlug",map,"fromPos","toPos",map_id,from_position_id,to_position_id
 on public.lineups for each row execute function private.vb_link_map();
alter table public.lineups alter column map_id set not null;
create policy "Respect map visibility" on public.lineups as restrictive for select to anon,authenticated
 using (map_id in (select id from public.maps));

-- A single transaction covers the map, all points, and renames in older clients.
create function public.save_valobook_map(doc jsonb) returns uuid language plpgsql security invoker set search_path='' as $$
declare
 mid uuid := (doc->>'id')::uuid;
 rev timestamptz := (doc->>'updated_at')::timestamptz;
 areas text[] := array(select jsonb_array_elements_text(doc->'sites'));
 pts jsonb := doc->'positions';
 title text := btrim(doc->>'name');
begin
 if not private.valobook_admin() then raise exception 'admin_only'; end if;
 if jsonb_typeof(pts) is distinct from 'array' or jsonb_array_length(pts)>200 then raise exception 'invalid_points'; end if;
 if mid is null then
   insert into public.maps(name,slug,image,minimap,sites,is_active,is_competitive)
   values (title,doc->>'slug',doc->>'image',doc->>'minimap',areas,(doc->>'is_active')::boolean,(doc->>'is_competitive')::boolean)
   returning id into mid;
 else
   update public.maps set name=title,sites=areas, image=doc->>'image',minimap=doc->>'minimap',
   is_active=(doc->>'is_active')::boolean,is_competitive=(doc->>'is_competitive')::boolean,updated_at=clock_timestamp()
   where id=mid and updated_at=rev;
   if not found then raise exception 'stale_map'; end if;
 end if;
 if exists(select 1 from public.lineups l where l.map_id=mid and not (l.site=any(areas))) then raise exception 'site_in_use'; end if;
 if exists(select 1 from jsonb_array_elements(pts) p where p->>'site'<>'Chung' and not ((p->>'site')=any(areas))) then raise exception 'invalid_site'; end if;
 if exists(select 1 from public.map_positions p join jsonb_array_elements(pts) d on (d->>'id')::uuid=p.id where p.map_id<>mid)
 then raise exception 'wrong_map'; end if;
 delete from public.map_positions p where p.map_id=mid and not exists
  (select from jsonb_array_elements(pts) d where (d->>'id')::uuid=p.id);
 insert into public.map_positions as old(id,map_id,name,site,x,y,aliases,enabled)
 select d.id,mid,btrim(d.name),d.site,d.x,d.y,coalesce(d.aliases,'{}'),coalesce(d.enabled,true)
 from jsonb_to_recordset(pts) as d(id uuid,name text,site text,x numeric,y numeric,aliases text[],enabled boolean)
 on conflict(id) do update set name=excluded.name,site=excluded.site,x=excluded.x,y=excluded.y,
 aliases=excluded.aliases,enabled=excluded.enabled,updated_at=clock_timestamp()
 where old.map_id=mid and (old.name,old.site,old.x,old.y,old.aliases,old.enabled)
 is distinct from (excluded.name,excluded.site,excluded.x,excluded.y,excluded.aliases,excluded.enabled);
 with resolved as (
 select l.id,coalesce(f.name,l."fromPos") as f,coalesce(t.name,l."toPos") as t, f.id fid,t.id tid
 from public.lineups l
 left join public.map_positions f on f.map_id=mid and (l.from_position_id=f.id or (l.from_position_id is null and lower(l."fromPos")=lower(f.name)))
 left join public.map_positions t on t.map_id=mid and (l.to_position_id=t.id or (l.to_position_id is null and lower(l."toPos")=lower(t.name)))
 where l.map_id=mid)
 update public.lineups l set map=title,"fromPos"=r.f,"toPos"=r.t from resolved r where l.id=r.id
 and (l.map,l."fromPos",l."toPos",l.from_position_id,l.to_position_id) is distinct from (title,r.f,r.t,r.fid,r.tid);
 return mid;
end $$;
revoke all on function public.save_valobook_map(jsonb) from public,anon;
grant execute on function public.save_valobook_map(jsonb) to authenticated;

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
 values('valobook-maps','valobook-maps',true,10485760,array['image/png','image/webp','image/jpeg']);
create policy "Manage map images" on storage.objects for all to authenticated
 using(bucket_id='valobook-maps' and (select private.valobook_admin()))
 with check(bucket_id='valobook-maps' and (select private.valobook_admin())
 and (storage.foldername(name))[1]=(select auth.uid())::text and storage.extension(name) in ('png','jpg','webp'));
