begin;

create schema if not exists private;
revoke all on schema private from public;

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text check (char_length(display_name) <= 120),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.tours (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references public.profiles (id),
  title text not null check (title ~ '[^[:space:]]' and char_length(title) <= 200),
  description text,
  duration_label text check (char_length(duration_label) <= 80),
  cover_path text check (split_part(cover_path, '/', 1) = owner_id::text and split_part(cover_path, '/', 2) <> ''),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, owner_id)
);

create table public.stops (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references public.profiles (id),
  title text not null check (title ~ '[^[:space:]]' and char_length(title) <= 200),
  description text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, owner_id)
);

create table public.tour_stops (
  owner_id uuid not null default auth.uid() references public.profiles (id),
  tour_id uuid not null,
  stop_id uuid not null,
  sort_order integer not null check (sort_order >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (tour_id, stop_id),
  constraint tour_stops_itinerary_order unique (tour_id, sort_order) deferrable initially immediate,
  foreign key (tour_id, owner_id) references public.tours (id, owner_id) on delete cascade,
  foreign key (stop_id, owner_id) references public.stops (id, owner_id) on delete restrict
);

create table public.notes (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references public.profiles (id),
  stop_id uuid not null,
  title text not null check (title ~ '[^[:space:]]' and char_length(title) <= 200),
  type text not null default 'general'
    check (type in ('general', 'guide_script', 'cultural_knowledge', 'vocabulary', 'guest_qa', 'operation')),
  content jsonb not null default '{"type":"doc","content":[]}'::jsonb
    check ((
      jsonb_typeof(content) = 'object'
      and content ->> 'type' = 'doc'
      and jsonb_typeof(content -> 'content') = 'array'
    ) is true),
  content_text text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (stop_id, owner_id) references public.stops (id, owner_id) on delete cascade
);

create index tours_owner_idx on public.tours (owner_id);
create index stops_owner_idx on public.stops (owner_id);
create index tour_stops_owner_idx on public.tour_stops (owner_id);
create index tour_stops_stop_idx on public.tour_stops (stop_id, owner_id);
create index notes_owner_idx on public.notes (owner_id);
create index notes_stop_updated_idx on public.notes (stop_id, owner_id, updated_at desc, id);

create function private.set_updated_at()
returns trigger language plpgsql set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create function private.create_handbook_profile()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  insert into public.profiles (id) values (new.id) on conflict (id) do nothing;
  return new;
end;
$$;

revoke all on function private.set_updated_at() from public, anon, authenticated;
revoke all on function private.create_handbook_profile() from public, anon, authenticated;

-- Prevent a user from being created between the backfill and trigger installation.
create trigger create_handbook_profile
after insert on auth.users
for each row execute function private.create_handbook_profile();

insert into public.profiles (id)
select id from auth.users
on conflict (id) do nothing;

do $$
declare
  table_name text;
  ownership_column text;
begin
  foreach table_name in array array['profiles', 'tours', 'stops', 'tour_stops', 'notes'] loop
    ownership_column := case when table_name = 'profiles' then 'id' else 'owner_id' end;
    execute format('alter table public.%I enable row level security', table_name);
    execute format('revoke all on table public.%I from public, anon, authenticated', table_name);
    execute format('grant select on table public.%I to authenticated', table_name);
    execute format(
      'create policy owner_access on public.%I for all to authenticated using ((select auth.uid()) = %I) with check ((select auth.uid()) = %I)',
      table_name, ownership_column, ownership_column
    );
    execute format(
      'create trigger set_updated_at before update on public.%I for each row execute function private.set_updated_at()',
      table_name
    );
  end loop;
end;
$$;

-- Auth manages profile creation/deletion. Clients cannot write IDs, owners or timestamps.
grant update (display_name) on public.profiles to authenticated;
grant insert (title, description, duration_label, cover_path),
      update (title, description, duration_label, cover_path),
      delete on public.tours to authenticated;
grant insert (title, description), update (title, description), delete on public.stops to authenticated;
grant insert (tour_id, stop_id, sort_order), update (sort_order), delete on public.tour_stops to authenticated;
grant insert (stop_id, title, type, content, content_text),
      update (title, type, content, content_text),
      delete on public.notes to authenticated;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('handbook-images', 'handbook-images', false, 5242880, array['image/jpeg', 'image/png', 'image/webp']);

-- The restrictive policy also protects this bucket from any broader project policies.
create policy handbook_images_require_owner on storage.objects
as restrictive for all to public
using (
  bucket_id <> 'handbook-images'
  or (
    owner_id = (select auth.uid()::text)
    and (storage.foldername(name))[1] = (select auth.uid()::text)
  )
)
with check (
  bucket_id <> 'handbook-images'
  or (
    owner_id = (select auth.uid()::text)
    and (storage.foldername(name))[1] = (select auth.uid()::text)
  )
);

create policy handbook_images_owner_access on storage.objects
for all to authenticated
using (bucket_id = 'handbook-images')
with check (bucket_id = 'handbook-images');

commit;
