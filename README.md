# guide.

Your personal field handbook.

## Local development

Use Node.js 24 LTS and npm. With nvm, run `nvm install` and `nvm use` from the repository root.

Copy `.env.example` to the Git-ignored `.env.local` if needed. Put the Supabase Project URL and Publishable Key in the two named variables. Use the project origin with no path. Keep local credentials out of Git and use the publishable key for application clients.

```sh
npm ci
npm run dev
```

Open <http://localhost:3000>. Normal development and production both require a Supabase session to open the handbook. The Login screen shows a configuration message when the public settings are missing or invalid. Explore lists your saved tours. Use **New tour** to create a tour and **Stop library** to create or edit reusable stops. A tour’s itinerary can attach existing stops, add a new stop, move stops up or down, and detach stops. Open a stop and choose **New note** to write a guide note.

To reopen the approved illustrative UI without signing in, start a separate development server with `GUIDEBOOK_PREVIEW=1 npm run dev`. The sign-in screen in that mode is read-only, and the preview editor keeps changes only while that screen is open. Production builds ignore the preview switch.

## Supabase setup

Both migrations are applied to `guidebook` (`nkembzvhhigkvfogfrrj`), which the Supabase CLI labels `production`. The CLI and MCP confirmed `20261208000000` for the foundation and `20261208000100` for itinerary reorder. The hosted catalog confirms the reorder function’s execution grants, the existing RLS and unique-position constraint, and the private `handbook-images` bucket.

1. In **Authentication → Sign In / Providers**, enable Email and **Confirm email**, and disable public signup and anonymous sign-ins. These settings were verified on the linked project. [Supabase Auth configuration](https://supabase.com/docs/guides/auth/general-configuration)
2. For a fresh project, verify the linked project reference and run `supabase db push --remote --dry-run`. After approval, apply the reviewed [foundation migration](supabase/migrations/20261208000000_handbook_foundation.sql) with `supabase db push --remote` and verify the version with `supabase migration list --remote`. [Supabase database migrations](https://supabase.com/docs/guides/deployment/database-migrations)
3. In **Authentication → Users**, manually create the owner account with an email and a strong password. Confirm the email according to the project's Auth settings before testing. The migration backfills profiles for existing Auth accounts, and an insert trigger creates profiles for new accounts. No public signup, recovery screen, or email callback is required by these password-only app flows.
4. Restart the app. Check invalid and valid sign-in, profile creation, Account, session persistence after reload, token refresh, sign-out, and the redirect from a protected URL after sign-out.
5. With separate approval, use two test accounts and synthetic records and images on a disposable hosted Supabase project. Use the publishable key and each user's session to verify own-record access, anonymous denial, cross-owner read/write/delete denial, rejected cross-owner itinerary and note references, and private image isolation through the Data and Storage APIs. Remove the synthetic objects and rows after testing.

The database restricts referenced stops and notes to the same owner. Deleting a tour removes its itinerary links, and deleting a still-attached stop is blocked. Deleting an unassigned stop cascades to its notes. Account deletion requires first removing the account's relational content and deleting its stored files through the Storage API. There is no account-deletion UI.

For local SQL regression checks, use a disposable Supabase instance with the migration applied, the standard loopback PostgreSQL port 54322, and a local `psql` client. Run `npm run test:rls`. Its synthetic rows and temporary test policy are inside a rolled-back transaction. The app itself does not require Docker or a local database.

Final local verification passed lint, TypeScript, formatting, and the production build on Node.js 24.23.0 LTS. Prettier checks `supabase/config.jsonc` and skips the generated `supabase/.temp/` and `supabase/.branches/` directories, which Git also ignores.

Both test accounts passed hosted SDK authentication and browser sign-in, session persistence, and sign-out checks. Hosted Data and Storage API checks passed in both ownership directions. Cleanup was verified with zero business rows and zero Storage objects, and both test accounts and profiles were preserved. The owner approved this run as a one-time exception for the empty development project `nkembzvhhigkvfogfrrj`. Future fixture tests still require an authorized disposable hosted target.

The performance advisor flagged the composite `tour_stops_tour_id_owner_id_fkey` on `public.tour_stops (tour_id, owner_id)` as lacking a covering index. It also reported six indexes without recorded use on the empty hosted schema. See [the P1.3 log](PHASE_1.md#2026-12-08--p13-post-migration-verification) for the index names.

## Tour and stop management

Apply both migrations to a disposable local Supabase database for the complete P1.4 flow. The [itinerary migration](supabase/migrations/20261208000100_swap_itinerary_stops.sql) adds an authenticated, invoker-rights function that swaps two adjacent positions in one statement and rejects stale positions. Hosted installation and the P1.4 smoke test are verified. Future hosted fixture tests require separate approval.

Tour covers use the private `handbook-images` bucket. The app accepts JPEG, PNG, and WebP up to **3 MiB** and checks the file signature before upload. Next.js caps Server Action request bodies at **4 MiB**, leaving room for multipart form data below Vercel’s default 4.5 MB cap. The Storage bucket retains its **5 MiB** limit. Potential future improvements are direct browser uploads to Supabase and client-side image compression. [Vercel payload limit](https://vercel.com/docs/errors/function_payload_too_large)

Each cover uses a randomized path under the signed-in owner’s `tour-covers/` folder and an authenticated, same-origin media URL for reads. Image replacement saves the new reference before trying to remove the old object. If cleanup cannot be confirmed, preserve referenced files and compare the owner’s `tour-covers/` listing with their current `tours.cover_path` values using an authenticated client. With other edits paused, remove only confirmed unreferenced files through the Storage API.

P1.4 verification passed lint, TypeScript, formatting, and the production build on Node.js 24.23.0 LTS. Both SQL suites and six multi-connection scenarios passed on disposable PostgreSQL 17.12. Browser flows used a loopback Supabase protocol mock and checked 360 × 800, 390 × 844, 768 × 1024, 1024 × 768, and 1440 × 900. They also covered upload and database-write failures, preservation of the existing cover, and cleanup. Desktop and mobile captures are in `artifacts/p1.4/`.

For hosted smoke testing, first obtain permission for temporary fixtures on the chosen hosted target. Use two approved accounts and the publishable key. With account A, create two tours that share a stop, attach another stop, reorder using two tabs, and confirm persistence after reload. Confirm account B cannot read or change A’s tours, itinerary, or cover. Upload, replace, and remove a cover, check that deleting one tour preserves the shared stop, and delete only the tracked test rows and objects. Verify cleanup and preserve the accounts.

The final P1.4 smoke test ran the local production build against hosted Supabase using two explicitly approved accounts verified by authenticated email and UUID. It passed Tour and Stop CRUD, stop and note counts, shared-stop preservation, two-tab stale reorder rejection, cross-owner denial in both directions, and private cover validation, delivery, replacement, removal, and cleanup. MCP confirmed zero business rows and Storage objects after cleanup, with all three accounts and profiles preserved. The one-time exception for this run has expired. No Vercel deployment was tested.

## Guide notes

Notes belong to a reusable stop and appear through every tour that uses it. The open-source Tiptap 3.35.2 editor supports headings, paragraphs, bold, italic, underline, lists, checklists, quotes, links, dividers, tables, images, undo, and redo. Choose **Save note** to persist changes. Failed saves leave the draft in the editor. A stale edit prompts you to copy your changes before reloading. Drafts live in the current tab until saved.

The existing `notes.content` stores validated Tiptap JSON and `notes.content_text` holds derived Unicode plain text for later search. The reader renders validated nodes with React, and links allow HTTP, HTTPS, and mailto. This milestone requires no migration.

Inline JPEG, PNG, or WebP images are previewed locally until Save. Each file uploads in a separate request and is capped at 3 MiB. The application checks file signatures and caps notes at 12 image nodes. Files pass through the owner’s private `note-staging/` folder and are copied to unique `note-images/` paths for the save. The note stores stable paths. The reader and editor load images through an owner-checked, uncached media route.

The app cleans up staging files after save or a handled failure. It checks for saved references before removing old images after replacement or deletion. If a request is interrupted and cleanup cannot be confirmed, pause editing and inspect that owner’s `note-staging/` and `note-images/` folders. Delete only abandoned staging objects or image paths confirmed absent from the owner’s saved note JSON and tour cover references. Keep any object whose reference status is uncertain.

P1.5 passed lint, TypeScript, formatting, production build, four note tests, and both SQL suites on Node.js 24.23.0 LTS. The production build passed loopback browser verification at 360 × 800, 390 × 844, 768 × 1024, 1024 × 768, and 1440 × 900. Desktop and mobile captures are in `artifacts/p1.5/`.

Hosted P1.5 integration used the local production build and two approved accounts. It verified note CRUD, rich-text JSON and bilingual plain text, shared tour counts, stale-save protection, bidirectional owner isolation, and private JPEG, PNG, and WebP promotion, signing, replacement, and cleanup. Signed image URLs grant temporary bearer access. MCP confirmed zero remaining fixture rows and objects and preserved all three accounts and profiles. The one-time test exception has expired. Future hosted fixture tests require separate authorization. Vercel, physical-device, and screen-reader checks remain pending.

## Production readiness

See the [production readiness and recovery runbook](docs/production-readiness.md) for the read-only hosted findings, image timeout recovery, backups, and the manual Vercel procedure. Deployment requires owner approval. Prior hosted fixture exceptions have expired.

P1.6.1 passed lint, TypeScript, formatting, the production build, four note tests, both SQL suites, six concurrency checks, and four isolated browser suites on Node.js 24.23.0 LTS. Axe and responsive checks passed at the five Phase 1 viewports. The cover and note flows both rendered a 3,134,998-byte PNG. A simulated Storage timeout preserved the saved image and demonstrated late staging cleanup. Hosted near-limit uploads, Vercel HTTPS, physical devices, and manual screen-reader testing remain pending.

Run the production-build browser regressions with `npx playwright install chromium` and `npm run test:browser`. To use an existing Chrome installation, set `GUIDEBOOK_TEST_BROWSER_CHANNEL=chrome`. The runner builds in a separate directory and uses synthetic accounts and loopback Auth, Data, and Storage. It does not load local dotenv files or hosted test credentials.

The final review confirmed server-only session handling and production build isolation. The app no longer issues browser-facing signed image URLs. Private pages, actions, and image responses declare no-store, and the image endpoint rechecks the current session and owner for each request. Storage deadlines are per operation. Late upstream writes can still leave unreferenced objects, and multi-image saves require a deployed duration check. The Git index was empty and local environment files remained ignored.

## Commands

| Command                  | Purpose                                                                      |
| ------------------------ | ---------------------------------------------------------------------------- |
| `npm run dev`            | Start the local development server                                           |
| `npm run lint`           | Run ESLint                                                                   |
| `npm run typecheck`      | Generate Next.js route types and check TypeScript                            |
| `npm run format:check`   | Check formatting with Prettier                                               |
| `npm run format`         | Apply Prettier formatting                                                    |
| `npm run build`          | Create the production build                                                  |
| `npm run start`          | Serve the production build locally                                           |
| `npm run test:rls`       | Run SQL ownership and integrity assertions against disposable local Supabase |
| `npm run test:itinerary` | Run atomic reorder and stale-position assertions after both local migrations |
| `npm run test:browser`   | Run production-build browser and accessibility regressions on loopback       |
| `npm run test:notes`     | Run document, safe-link, image-path and upload-validation tests              |

See [PHASE_1.md](PHASE_1.md) for actual verification results and pending deployment checks.
