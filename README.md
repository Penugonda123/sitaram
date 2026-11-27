# Sita Rama Wedding Atelier

A Next.js App Router invitation builder with a CSS 3D paper envelope, live mobile and desktop previews, and a browser-local demo. CSS 3D brings the envelope to life on devices without WebGL.

## Local preview

Use Node.js 22+ and npm.

```sh
npm ci
npm run dev
```

Open http://localhost:3000 for the landing page, http://localhost:3000/invite/sita-rama for the sample and http://localhost:3000/admin for the studio. Select **Duplicate sample** to start editing, or **Create invitation** to start a new draft. The sample is fictional. Drafts, uploads and guest responses are browser-local when Supabase is unconfigured. Local invitation links work in the browser that published them. Drafts and their uploaded files are saved in IndexedDB. Existing local drafts are picked up automatically. Browser storage limits still apply.

## Supabase and Vercel

1. Create a Supabase project and apply `supabase/001_wedding.sql` to a fresh database. Then apply `supabase/002_admin_only.sql`. For an existing database that already has the first migration, apply only the second.
2. Create an email/password account in Supabase Authentication for each administrator. Run the following in the Supabase SQL Editor with the administrator's actual email address. Users must sign out and back in after receiving the role.

   ```sql
   update auth.users
   set raw_app_meta_data = coalesce(raw_app_meta_data, '{}'::jsonb)
     || '{"wedding_role":"admin"}'::jsonb
   where email = 'your-admin-email@example.com';
   ```
3. Copy `.env.example` to `.env.local` and set the Supabase URL and public anon key. Never use a service role key in the browser.
4. Restart the dev server and sign in at `/admin`. Create a fresh draft, upload your images and optional MP3, and click **Publish**. Browser-local invitations are separate from Supabase data.
5. For Vercel, import the project as Next.js and set the same environment variables before building. Go directly to `/admin` for studio sign-in. Copy the published `/invite/<slug>` link from the studio to share with guests. The home page only links to the sample invitation. On Vercel, studio and draft preview routes require Supabase configuration. Verify the guest view and RSVP in a signed-out browser.

Public reads require published invitations. Row Level Security limits owner editing and RSVP reads. Uploads are private. Guests can obtain short-lived signed URLs for media referenced by a published invitation. Issued URLs are valid until their expiration.

## Artwork and video reference

The supplied workspace contained the written brief only. Original interim Sita–Rama artwork is bundled as WebP. Upload approved artwork in **Artwork, music & theme** or replace `public/sita-rama.webp` to update the global sample and landing page. To inspect an added reference locally before revising the timings, use `ffmpeg -i references/wedding.mp4 -vf fps=2 work/frame-%04d.png` after creating `work/`. The envelope animation uses CSS keyframes in `app/style.css`.

The sample is silent. Add your own MP3 using the studio. Music starts from the opening gesture when enabled.

## Verification

```sh
npm run lint
npm run typecheck
npm run build
npm start
```

For the mobile browser tests, build first, then run `npx playwright install chromium` and `npm test`. The suite starts its own local production server on port 3100. Set `WEDDING_CHROMIUM` to use an existing Chromium executable.
