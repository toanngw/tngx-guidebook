begin;

create function public.swap_itinerary_stops(
  p_tour_id uuid,
  p_left_stop_id uuid,
  p_right_stop_id uuid,
  p_left_position integer,
  p_right_position integer
)
returns boolean
language plpgsql
security invoker
set search_path = ''
as $$
declare
  caller_id uuid := auth.uid();
  ordered_stops uuid[];
begin
  if caller_id is null or not exists (
    select 1 from public.tours
    where id = p_tour_id and owner_id = caller_id
    for update
  ) then
    return false;
  end if;

  if p_left_position < 0 or p_right_position <= p_left_position then
    return false;
  end if;

  select array_agg(stop_id order by sort_order)
    into ordered_stops
  from (
    select stop_id, sort_order
    from public.tour_stops
    where tour_id = p_tour_id and owner_id = caller_id
      and sort_order between p_left_position and p_right_position
    order by sort_order
    for update
  ) as locked_stops;

  if ordered_stops is distinct from array[p_left_stop_id, p_right_stop_id]
    or not exists (
      select 1 from public.tour_stops
      where tour_id = p_tour_id and owner_id = caller_id
        and stop_id = p_left_stop_id and sort_order = p_left_position
    )
    or not exists (
      select 1 from public.tour_stops
      where tour_id = p_tour_id and owner_id = caller_id
        and stop_id = p_right_stop_id and sort_order = p_right_position
    )
  then
    return false;
  end if;

  -- The existing deferrable unique constraint checks the final positions
  -- at statement end, so both rows can move together without a spare rank.
  update public.tour_stops
  set sort_order = case when stop_id = p_left_stop_id then p_right_position else p_left_position end
  where tour_id = p_tour_id and owner_id = caller_id
    and stop_id in (p_left_stop_id, p_right_stop_id);

  return true;
end;
$$;

revoke all on function public.swap_itinerary_stops(uuid, uuid, uuid, integer, integer) from public, anon, authenticated;
grant execute on function public.swap_itinerary_stops(uuid, uuid, uuid, integer, integer) to authenticated;

commit;
