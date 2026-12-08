-- Run as database owner against a disposable Supabase database after the migration.
-- Fixtures and the temporary Storage policy are rolled back at the end.
begin;

insert into auth.users (id) values
  ('10000000-0000-4000-8000-000000000001'),
  ('10000000-0000-4000-8000-000000000002');

insert into public.tours (id, owner_id, title) values
  ('20000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001', 'Test tour A'),
  ('20000000-0000-4000-8000-000000000002', '10000000-0000-4000-8000-000000000002', 'Test tour B'),
  ('20000000-0000-4000-8000-000000000003', '10000000-0000-4000-8000-000000000001', 'Test shared tour A');
insert into public.stops (id, owner_id, title) values
  ('30000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001', 'Test stop A'),
  ('30000000-0000-4000-8000-000000000002', '10000000-0000-4000-8000-000000000002', 'Test stop B');
insert into public.tour_stops (owner_id, tour_id, stop_id, sort_order) values
  ('10000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-000000000001', '30000000-0000-4000-8000-000000000001', 0),
  ('10000000-0000-4000-8000-000000000002', '20000000-0000-4000-8000-000000000002', '30000000-0000-4000-8000-000000000002', 0),
  ('10000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-000000000003', '30000000-0000-4000-8000-000000000001', 0);
insert into public.notes (owner_id, stop_id, title) values
  ('10000000-0000-4000-8000-000000000001', '30000000-0000-4000-8000-000000000001', 'Test note A'),
  ('10000000-0000-4000-8000-000000000002', '30000000-0000-4000-8000-000000000002', 'Test note B');
insert into storage.objects (bucket_id, name, owner_id) values
  ('handbook-images', '10000000-0000-4000-8000-000000000001/test-a.webp', '10000000-0000-4000-8000-000000000001'),
  ('handbook-images', '10000000-0000-4000-8000-000000000002/test-b.webp', '10000000-0000-4000-8000-000000000002');

-- A broader permissive policy must not bypass the bucket restriction.
create policy handbook_rls_test_broad on storage.objects for all to public
using (true) with check (true);

set local role anon;
do $$
declare table_name text;
begin
  foreach table_name in array array['profiles', 'tours', 'stops', 'tour_stops', 'notes'] loop
    if has_table_privilege(current_user, format('public.%I', table_name), 'SELECT')
      or has_any_column_privilege(current_user, format('public.%I', table_name), 'INSERT, UPDATE')
      or has_table_privilege(current_user, format('public.%I', table_name), 'DELETE') then
      raise exception 'Anonymous access to %', table_name;
    end if;
  end loop;
  if exists (select 1 from storage.objects where bucket_id = 'handbook-images') then
    raise exception 'Anonymous media read allowed';
  end if;
end;
$$;
reset role;

set local role authenticated;
select set_config('request.jwt.claim.sub', '10000000-0000-4000-8000-000000000001', true);
do $$
declare
  owner_a constant uuid := '10000000-0000-4000-8000-000000000001';
  owner_b constant uuid := '10000000-0000-4000-8000-000000000002';
  tour_a constant uuid := '20000000-0000-4000-8000-000000000001';
  tour_b constant uuid := '20000000-0000-4000-8000-000000000002';
  shared_tour constant uuid := '20000000-0000-4000-8000-000000000003';
  stop_a constant uuid := '30000000-0000-4000-8000-000000000001';
  stop_b constant uuid := '30000000-0000-4000-8000-000000000002';
  test_tour uuid;
  affected integer;
begin
  if not exists (select 1 from public.profiles where id = owner_a)
    or exists (select 1 from public.profiles where id = owner_b)
    or exists (select 1 from public.tours where owner_id = owner_b)
    or exists (select 1 from public.stops where owner_id = owner_b)
    or exists (select 1 from public.tour_stops where owner_id = owner_b)
    or exists (select 1 from public.notes where owner_id = owner_b)
    or exists (select 1 from storage.objects where bucket_id = 'handbook-images' and owner_id = owner_b::text) then
    raise exception 'Profile trigger or cross-owner read isolation failed';
  end if;

  update public.profiles set display_name = 'Changed' where id = owner_b;
  if found then raise exception 'Cross-owner profile update'; end if;
  update public.tours set title = 'Changed' where owner_id = owner_b;
  if found then raise exception 'Cross-owner tour update'; end if;
  update public.stops set title = 'Changed' where owner_id = owner_b;
  if found then raise exception 'Cross-owner stop update'; end if;
  update public.tour_stops set sort_order = 2 where owner_id = owner_b;
  if found then raise exception 'Cross-owner itinerary update'; end if;
  update public.notes set title = 'Changed' where owner_id = owner_b;
  if found then raise exception 'Cross-owner note update'; end if;
  update storage.objects set name = owner_a::text || '/moved.webp' where bucket_id = 'handbook-images' and owner_id = owner_b::text;
  if found then raise exception 'Cross-owner media update'; end if;

  delete from public.tours where owner_id = owner_b;
  if found then raise exception 'Cross-owner tour delete'; end if;
  delete from public.stops where owner_id = owner_b;
  if found then raise exception 'Cross-owner stop delete'; end if;
  delete from public.tour_stops where owner_id = owner_b;
  if found then raise exception 'Cross-owner itinerary delete'; end if;
  delete from public.notes where owner_id = owner_b;
  if found then raise exception 'Cross-owner note delete'; end if;
  delete from storage.objects where bucket_id = 'handbook-images' and owner_id = owner_b::text;
  if found then raise exception 'Cross-owner media delete'; end if;

  begin
    insert into public.tours (owner_id, title) values (owner_b, 'Changed');
    raise exception 'Spoofed tour owner accepted';
  exception when insufficient_privilege then null;
  end;
  begin
    update public.stops set owner_id = owner_b where id = stop_a;
    raise exception 'Stop ownership change accepted';
  exception when insufficient_privilege then null;
  end;
  begin
    insert into public.tour_stops (tour_id, stop_id, sort_order) values (tour_a, stop_b, 1);
    raise exception 'Cross-owner stop association accepted';
  exception when foreign_key_violation then null;
  end;
  begin
    insert into public.tour_stops (tour_id, stop_id, sort_order) values (tour_b, stop_a, 1);
    raise exception 'Cross-owner tour association accepted';
  exception when foreign_key_violation then null;
  end;
  begin
    insert into public.notes (stop_id, title) values (stop_b, 'Changed');
    raise exception 'Cross-owner note association accepted';
  exception when foreign_key_violation then null;
  end;
  begin
    insert into public.notes (stop_id, title, content) values (stop_a, 'Invalid document', '{}');
    raise exception 'Invalid note document accepted';
  exception when check_violation then null;
  end;
  begin
    insert into storage.objects (bucket_id, name, owner_id) values ('handbook-images', owner_b::text || '/spoof.webp', owner_a::text);
    raise exception 'Cross-owner media insertion accepted';
  exception when insufficient_privilege then null;
  end;
  begin
    update storage.objects set name = owner_b::text || '/moved.webp'
    where bucket_id = 'handbook-images' and owner_id = owner_a::text;
    raise exception 'Media moved into another owner’s folder';
  exception when insufficient_privilege then null;
  end;

  insert into public.tours (title) values ('Own test tour') returning id into test_tour;
  update public.tours set title = 'Updated own tour' where id = test_tour;
  if not found then raise exception 'Own tour update denied'; end if;
  delete from public.tours where id = test_tour;
  if not found then raise exception 'Own tour delete denied'; end if;

  insert into storage.objects (bucket_id, name, owner_id) values ('handbook-images', owner_a::text || '/new.webp', owner_a::text);
  update storage.objects set name = owner_a::text || '/renamed.webp' where bucket_id = 'handbook-images' and name = owner_a::text || '/new.webp';
  if not found then raise exception 'Own media update denied'; end if;
  delete from storage.objects where bucket_id = 'handbook-images' and name = owner_a::text || '/renamed.webp';
  if not found then raise exception 'Own media delete denied'; end if;

  delete from public.tours where id = tour_a;
  get diagnostics affected = row_count;
  if affected <> 1 or exists (select 1 from public.tour_stops where tour_id = tour_a)
    or not exists (select 1 from public.stops where id = stop_a)
    or not exists (select 1 from public.notes where stop_id = stop_a)
    or not exists (select 1 from public.tour_stops where tour_id = shared_tour and stop_id = stop_a) then
    raise exception 'Tour deletion did not preserve shared stop and note';
  end if;
  begin
    delete from public.stops where id = stop_a;
    raise exception 'Attached stop deletion accepted';
  exception when foreign_key_violation or restrict_violation then null;
  end;

  delete from public.tour_stops where tour_id = shared_tour and stop_id = stop_a;
  delete from public.stops where id = stop_a;
  if exists (select 1 from public.notes where stop_id = stop_a) then
    raise exception 'Unassigned stop deletion did not cascade to its note';
  end if;
end;
$$;

select set_config('request.jwt.claim.sub', '10000000-0000-4000-8000-000000000002', true);
do $$
begin
  if (select count(*) from public.tours) <> 1
    or (select count(*) from public.stops) <> 1
    or (select count(*) from public.notes) <> 1
    or (select count(*) from storage.objects where bucket_id = 'handbook-images') <> 1 then
    raise exception 'User B data changed or isolation failed';
  end if;
end;
$$;
reset role;

rollback;
