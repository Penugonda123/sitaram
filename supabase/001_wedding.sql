create table public.invitations (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade default auth.uid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and slug <> 'sita-rama'),
  published boolean not null default false,
  content jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create table public.events (
  id uuid primary key default gen_random_uuid(),
  invitation_id uuid not null references public.invitations(id) on delete cascade,
  position integer not null,
  details jsonb not null,
  unique (invitation_id, position)
);
create table public.media_assets (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade default auth.uid(),
  path text not null unique,
  kind text not null check (kind in ('image','audio'))
);
create table public.rsvps (
  id uuid primary key default gen_random_uuid(),
  invitation_id uuid not null references public.invitations(id) on delete cascade,
  name text not null check (char_length(trim(name)) between 1 and 120),
  attending boolean not null,
  guests integer not null check ((attending and guests between 1 and 20) or (not attending and guests = 0)),
  message text not null default '' check (char_length(message) <= 2000),
  submitted_at timestamptz not null default now()
);
create index invitations_owner on public.invitations(owner_id);
create index rsvps_invitation on public.rsvps(invitation_id);
alter table public.invitations enable row level security;
alter table public.events enable row level security;
alter table public.media_assets enable row level security;
alter table public.rsvps enable row level security;
create policy "Published invitations" on public.invitations for select to anon,authenticated using (published);
create policy "Owner invitations" on public.invitations for all to authenticated using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));
create policy "Published events" on public.events for select to anon,authenticated using (exists (select 1 from public.invitations i where i.id = invitation_id and i.published));
create policy "Owner events" on public.events for all to authenticated using (exists (select 1 from public.invitations i where i.id = invitation_id and i.owner_id = (select auth.uid()))) with check (exists (select 1 from public.invitations i where i.id = invitation_id and i.owner_id = (select auth.uid())));
create policy "Owner media registry" on public.media_assets for all to authenticated using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()) and split_part(path,'/',1) = (select auth.uid())::text);
create policy "Guests can submit enabled RSVP" on public.rsvps for insert to anon,authenticated with check (exists (select 1 from public.invitations i where i.id = invitation_id and i.published and i.content->>'showRsvp' = 'true'));
create policy "Owners can read RSVPs" on public.rsvps for select to authenticated using (exists (select 1 from public.invitations i where i.id = invitation_id and i.owner_id = (select auth.uid())));

insert into storage.buckets (id,name,public,file_size_limit,allowed_mime_types)
values ('wedding-media','wedding-media',false,10485760,array['image/png','image/jpeg','image/webp','image/avif','audio/mpeg']);
create policy "Owners upload their media" on storage.objects for insert to authenticated
with check (bucket_id = 'wedding-media' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "Owners manage their media" on storage.objects for select to authenticated
using (bucket_id = 'wedding-media' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "Owners remove their media" on storage.objects for delete to authenticated
using (bucket_id = 'wedding-media' and (storage.foldername(name))[1] = (select auth.uid())::text);

-- Keep event rows current in the same transaction as each invitation save.
create function public.sync_wedding_events() returns trigger language plpgsql set search_path = '' as $$
begin
  delete from public.events where invitation_id = new.id;
  insert into public.events (invitation_id,position,details)
  select new.id, event.position::integer, event.details
  from jsonb_array_elements(
    jsonb_build_array(new.content->'ceremony', new.content->'reception')
    || coalesce(new.content->'events','[]'::jsonb)
  ) with ordinality as event(details, position)
  where event.details <> 'null'::jsonb
    and (event.position <> 1 or new.content->>'showCeremony' = 'true')
    and (event.position <> 2 or new.content->>'showReception' = 'true');
  return new;
end;
$$;
create trigger sync_wedding_events after insert or update of content on public.invitations
for each row execute function public.sync_wedding_events();

create policy "Guests can request published invitation media" on storage.objects for select to anon, authenticated
using (bucket_id = 'wedding-media' and exists (
  select 1 from public.invitations i
  where i.published
    and split_part(storage.objects.name,'/',1) = i.owner_id::text
    and (
      i.content->>'art' = 'wedding-media:' || storage.objects.name
      or (i.content->>'musicEnabled' = 'true' and i.content->>'music' = 'wedding-media:' || storage.objects.name)
      or (i.content->>'showStory' = 'true' and coalesce(i.content->'story','[]'::jsonb) @>
        jsonb_build_array(jsonb_build_object('image', 'wedding-media:' || storage.objects.name)))
    )
));

grant select on public.invitations, public.events to anon;
grant select, insert, update, delete on public.invitations, public.events, public.media_assets to authenticated;
grant insert on public.rsvps to anon, authenticated;
grant select on public.rsvps to authenticated;
