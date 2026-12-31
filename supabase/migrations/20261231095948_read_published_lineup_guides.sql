-- Keep the bucket private. Only expose files referenced by a visible lineup.
create policy "Read published lineup guides"
on storage.objects for select to anon, authenticated
using (
  bucket_id = 'lineup-guides'
  and exists (
    select 1
    from public.lineups l
    join public.maps m on m.id = l.map_id and m.is_active
    join public.agents a on a.slug = l."agentSlug" and a.is_active
    where l.deleted_at is null
      and l.id = split_part(storage.objects.name, '/', 2)
      and storage.objects.name in (
        l.steps -> 0 ->> 'image',
        l.steps -> 1 ->> 'image',
        l.steps -> 2 ->> 'image'
      )
  )
);
