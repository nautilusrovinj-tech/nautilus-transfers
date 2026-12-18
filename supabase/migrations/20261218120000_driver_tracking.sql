-- Driver location tracking during transfers.
-- Points are written only by the server (/api/driver/location, service role);
-- admins/dispatchers can read them. Kept 90 days (cleanup in the daily cron).

create table public.driver_locations (
  id bigint generated always as identity primary key,
  transfer_id uuid not null references public.transfers(id) on delete cascade,
  driver_id uuid not null references public.drivers(id) on delete cascade,
  lat double precision not null check (lat between -90 and 90),
  lng double precision not null check (lng between -180 and 180),
  accuracy real,
  speed real,
  heading real,
  recorded_at timestamptz not null,
  created_at timestamptz not null default now()
);

create index driver_locations_transfer_time
  on public.driver_locations (transfer_id, recorded_at);
create index driver_locations_created
  on public.driver_locations (created_at);

alter table public.driver_locations enable row level security;
create policy driver_locations_staff_read on public.driver_locations
  for select to authenticated using (public.is_staff());

-- One summary row per tracked transfer: live position + distance so far.
create table public.transfer_tracks (
  transfer_id uuid primary key references public.transfers(id) on delete cascade,
  driver_id uuid not null references public.drivers(id) on delete cascade,
  distance_km numeric(8,2) not null default 0,
  last_lat double precision,
  last_lng double precision,
  last_speed real,
  last_heading real,
  last_at timestamptz,
  started_at timestamptz not null default now()
);

alter table public.transfer_tracks enable row level security;
create policy transfer_tracks_staff_read on public.transfer_tracks
  for select to authenticated using (public.is_staff());

-- Keep the summary up to date on every new point.
create or replace function public.update_transfer_track()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  prev public.transfer_tracks%rowtype;
  step_km double precision := 0;
  seconds double precision;
begin
  select * into prev from public.transfer_tracks where transfer_id = new.transfer_id;

  if found and prev.last_lat is not null and coalesce(new.accuracy, 0) <= 50 then
    step_km := 2 * 6371 * asin(sqrt(
      power(sin(radians(new.lat - prev.last_lat) / 2), 2) +
      cos(radians(prev.last_lat)) * cos(radians(new.lat)) *
      power(sin(radians(new.lng - prev.last_lng) / 2), 2)
    ));
    seconds := greatest(extract(epoch from (new.recorded_at - prev.last_at)), 1);
    -- ignore GPS jumps faster than ~250 km/h
    if step_km * 1000 / seconds > 70 then
      step_km := 0;
    end if;
  end if;

  insert into public.transfer_tracks as t
    (transfer_id, driver_id, distance_km, last_lat, last_lng, last_speed, last_heading, last_at)
  values
    (new.transfer_id, new.driver_id, step_km, new.lat, new.lng, new.speed, new.heading, new.recorded_at)
  on conflict (transfer_id) do update set
    distance_km = t.distance_km + step_km,
    last_lat = excluded.last_lat,
    last_lng = excluded.last_lng,
    last_speed = excluded.last_speed,
    last_heading = excluded.last_heading,
    last_at = excluded.last_at,
    driver_id = excluded.driver_id
  where t.last_at is null or excluded.last_at >= t.last_at;

  return new;
end;
$$;

revoke all on function public.update_transfer_track() from public, anon, authenticated;

create trigger driver_locations_update_track
  after insert on public.driver_locations
  for each row execute function public.update_transfer_track();

-- Live updates for the dispatcher map.
alter publication supabase_realtime add table public.transfer_tracks;
