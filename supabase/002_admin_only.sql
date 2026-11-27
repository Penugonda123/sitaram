begin;

create function public.is_wedding_admin() returns boolean
language sql stable set search_path = ''
as $$
  select coalesce(auth.jwt() -> 'app_metadata' ->> 'wedding_role' = 'admin', false);
$$;

alter policy "Owner invitations" on public.invitations
using ((select public.is_wedding_admin()) and owner_id = (select auth.uid()))
with check ((select public.is_wedding_admin()) and owner_id = (select auth.uid()));

alter policy "Owner events" on public.events
using ((select public.is_wedding_admin()) and exists (
  select 1 from public.invitations i where i.id = invitation_id and i.owner_id = (select auth.uid())
))
with check ((select public.is_wedding_admin()) and exists (
  select 1 from public.invitations i where i.id = invitation_id and i.owner_id = (select auth.uid())
));

alter policy "Owner media registry" on public.media_assets
using ((select public.is_wedding_admin()) and owner_id = (select auth.uid()))
with check ((select public.is_wedding_admin()) and owner_id = (select auth.uid()) and split_part(path,'/',1) = (select auth.uid())::text);

alter policy "Owners can read RSVPs" on public.rsvps
using ((select public.is_wedding_admin()) and exists (
  select 1 from public.invitations i where i.id = invitation_id and i.owner_id = (select auth.uid())
));

alter policy "Owners upload their media" on storage.objects
with check ((select public.is_wedding_admin()) and bucket_id = 'wedding-media' and (storage.foldername(name))[1] = (select auth.uid())::text);
alter policy "Owners manage their media" on storage.objects
using ((select public.is_wedding_admin()) and bucket_id = 'wedding-media' and (storage.foldername(name))[1] = (select auth.uid())::text);
alter policy "Owners remove their media" on storage.objects
using ((select public.is_wedding_admin()) and bucket_id = 'wedding-media' and (storage.foldername(name))[1] = (select auth.uid())::text);

commit;
