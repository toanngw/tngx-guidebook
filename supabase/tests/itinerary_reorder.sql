begin;

insert into auth.users (id) values
  ('90000000-0000-4000-8000-000000000001'),
  ('90000000-0000-4000-8000-000000000002');

insert into public.tours (id, owner_id, title) values
  ('91000000-0000-4000-8000-000000000001', '90000000-0000-4000-8000-000000000001', 'Reorder test');
insert into public.stops (id, owner_id, title) values
  ('92000000-0000-4000-8000-000000000001', '90000000-0000-4000-8000-000000000001', 'First'),
  ('92000000-0000-4000-8000-000000000002', '90000000-0000-4000-8000-000000000001', 'Second'),
  ('92000000-0000-4000-8000-000000000003', '90000000-0000-4000-8000-000000000001', 'Third');
insert into public.tour_stops (owner_id, tour_id, stop_id, sort_order) values
  ('90000000-0000-4000-8000-000000000001', '91000000-0000-4000-8000-000000000001', '92000000-0000-4000-8000-000000000001', 0),
  ('90000000-0000-4000-8000-000000000001', '91000000-0000-4000-8000-000000000001', '92000000-0000-4000-8000-000000000002', 1),
  ('90000000-0000-4000-8000-000000000001', '91000000-0000-4000-8000-000000000001', '92000000-0000-4000-8000-000000000003', 2);

set local role anon;
do $$
begin
  if has_function_privilege(current_user, 'public.swap_itinerary_stops(uuid,uuid,uuid,integer,integer)', 'EXECUTE') then
    raise exception 'Anonymous role can execute itinerary reorder';
  end if;
end;
$$;

set local role authenticated;
select set_config('request.jwt.claim.sub', '90000000-0000-4000-8000-000000000002', true);
do $$
begin
  if public.swap_itinerary_stops(
    '91000000-0000-4000-8000-000000000001',
    '92000000-0000-4000-8000-000000000001',
    '92000000-0000-4000-8000-000000000002', 0, 1
  ) then raise exception 'Cross-owner reorder accepted'; end if;
end;
$$;

select set_config('request.jwt.claim.sub', '90000000-0000-4000-8000-000000000001', true);
do $$
declare
  tour constant uuid := '91000000-0000-4000-8000-000000000001';
  first_stop constant uuid := '92000000-0000-4000-8000-000000000001';
  second_stop constant uuid := '92000000-0000-4000-8000-000000000002';
  third_stop constant uuid := '92000000-0000-4000-8000-000000000003';
begin
  begin
    insert into public.tour_stops (tour_id, stop_id, sort_order)
      values (tour, first_stop, 3);
    raise exception 'A duplicate stop was attached';
  exception when unique_violation then null;
  end;
  if public.swap_itinerary_stops(tour, first_stop, third_stop, 0, 2) then
    raise exception 'Nonadjacent reorder accepted';
  end if;
  if public.swap_itinerary_stops(tour, first_stop, second_stop, 0, 2) then
    raise exception 'Wrong expected position accepted';
  end if;
  if not public.swap_itinerary_stops(tour, first_stop, second_stop, 0, 1) then
    raise exception 'Dense adjacent swap rejected';
  end if;
  if public.swap_itinerary_stops(tour, first_stop, second_stop, 0, 1) then
    raise exception 'Stale reorder accepted';
  end if;
  begin
    if not public.swap_itinerary_stops(tour, second_stop, first_stop, 0, 1) then
      raise exception 'Reverse swap failed before rollback';
    end if;
    raise exception using errcode = 'P1234', message = 'Rollback test swap';
  exception when sqlstate 'P1234' then null;
  end;

  if (select array_agg(stop_id order by sort_order) from public.tour_stops where tour_id = tour)
      is distinct from array[second_stop, first_stop, third_stop] then
    raise exception 'Reorder failed to persist the expected complete itinerary';
  end if;
end;
$$;

rollback;
