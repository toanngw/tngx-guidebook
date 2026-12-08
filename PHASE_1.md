# Phase 1 — Foundation & Core MVP

**Status:** In progress.\
**Release target:** v0.1 — private online guidebook.  
**Current milestone:** P1.1 through P1.5 are verified and approved. P1.6.1 passed the final pre-deployment review. Deployment awaits separate approval and deployed verification.

Read `AGENTS.md`, `PROJECT.md`, `DESIGN_SYSTEM.md`, and `ROADMAP.md` before implementation. Keep this file updated as the source of truth for Phase 1 progress. Do not proceed to later milestones automatically.

## 1. Scope and acceptance requirements

### Authentication

- Login with email/password for a pre-provisioned Supabase Auth account; logout and persistent session. No public signup, password reset screen or social login in P1. The owner can manage accounts in the Supabase dashboard.
- Protect private routes and every data mutation server-side. Invalid/expired sessions redirect to login or return a clear authorization error. No private content in unauthenticated responses.
- Set up the session-refresh integration appropriate to the installed Next.js/Supabase SSR versions. Do not rely on client-side hiding or unverified session claims.
- Create profile rows reliably for provisioned users (trigger or authenticated idempotent initialization); document the chosen approach and provisioning steps.

### Tours and stops

- Tour: create, list, read, edit, delete; title required, description/cover/duration label optional. Display real stop and note counts.
- Stop: create, read, edit, delete; title required, description optional. A user can add a new stop or select an existing own stop to attach to a tour. Keep unassigned stops accessible through an own-stop library/selector or management dialog.
- Itinerary: display stops in position order, move up/down, remove association. Do not duplicate stop data across tours. Prevent duplicate associations. Make shared edits explicit and protect against partial reorder failures.
- Deleting a tour removes only its associations and tour data; preserve reusable stops and notes. Removing an itinerary stop preserves the stop and its notes. Deleting a stop that belongs to any tour is blocked until detached; deleting an unassigned stop requires explicit confirmation that its notes will also be deleted. Deleting a note affects every tour context for that stop. Explain each impact in confirmation dialogs.

### Notes and media

- Note: create, list, read, edit and delete under a stop; title required, optional type (`general` default), rich-text body. Default ordering is most recently updated, with a deterministic ID tie-breaker. A single rich-text body can contain both English and Vietnamese.
- Tiptap supports paragraphs, headings, bold, italic, bullet/numbered lists, links, tables, task/checklist items and inline images. Use open-source extensions only, with safe link handling and an SSR-compatible initialization strategy.
- Save is explicit in P1. Show pending, failure, success; warn before leaving dirty forms where supported. A saved note must persist across reload and devices. Preserve editor JSON and derive plain text for future search. Test long Vietnamese text and content round-tripping.
- Support optional cover images and inline note images in private Supabase Storage. Allow JPEG, PNG and WebP. P1.4 tour covers have a 3 MiB application limit and the private bucket has a 5 MiB limit. Reject unsupported content and oversized files. Validate file signatures, use unique owner-scoped paths, and store stable object references. Generate signed URLs for authorized reads.
- Define safe cleanup for canceled uploads, replaced covers and deleted notes/tours. Never delete shared or still-referenced objects. Storage/DB operations are not a single transaction: document and safely handle partial failures. If cleanup cannot run immediately, record or document a repeatable owner-scoped cleanup path; do not expose orphan files.

### UI

Follow `DESIGN_SYSTEM.md` for all screens. Required user-facing pages/flows: Login, Explore, Tour Detail, Tour Create/Edit, Stop Detail, Stop Create/Edit/Attach/Reorder, Note Detail, Note Create/Edit, account/logout. Empty states, loading states, error feedback, confirmation dialogs and image fallbacks are required. Only working controls in production. Global search, saved notes, language tabs, dedicated reading mode and other P2/P3 navigation are excluded.

## 2. Initial database specification

Use UUID primary keys with defaults, `timestamptz` timestamps defaulting to `now()`, foreign keys, appropriate uniqueness and indexes. Maintain `updated_at` through a trigger or a consistent server/database mechanism. The schema below is a contract, not executable SQL. Generate reviewed migrations and database types in P1.3.

| Table | Required fields / relationships |
|---|---|
| `profiles` | `id` UUID PK → `auth.users.id`; optional `display_name`; `created_at`, `updated_at` |
| `tours` | `id` UUID PK; `owner_id` UUID → profiles; `title`, nullable `description`, nullable `duration_label`, nullable `cover_path`; timestamps |
| `stops` | `id` UUID PK; `owner_id` UUID → profiles; `title`, nullable `description`; timestamps |
| `tour_stops` | `owner_id`, `tour_id`, `stop_id`, `sort_order` integer >= 0; PK or unique `(tour_id, stop_id)`; unique `(tour_id, sort_order)`; timestamps |
| `notes` | `id` UUID PK; `owner_id`, `stop_id`, `title`, `type` (allowlist, default `general`), `content` JSONB (Tiptap doc), `content_text` text; timestamps |

Additional columns or a minimal `attachments` table are allowed only if required for safe Phase 1 image references/cleanup. No tables for P2 features yet. Ensure any additional table follows the same ownership/RLS rules.

### Integrity and indexing

- Enforce same-owner relationships at database level, not only UI/server checks. Recommended: unique `(id, owner_id)` on tours/stops, composite FKs from `tour_stops` to both entities, and from `notes` to stops. Use constraints/policies or an equivalent robust design.
- Cascade tour deletion to `tour_stops` only; restrict stop deletion while referenced by an itinerary; cascade deletion of its notes after explicit confirmation for an unassigned stop. Handle storage cleanup separately. Define account deletion behavior and document it; no account-delete UI in P1.
- Index owner IDs, foreign keys, itinerary order and note update order as appropriate. Enforce nonblank bounded titles, valid types, nonnegative positions, and JSON document shape at a practical DB/application level. Use Zod for inputs and server-derived plain text.
- Reorder atomically using a transaction-backed, owner-checked database function or equivalent solution. Preserve unique positions without transient collisions (e.g., deferred constraint or safe temporary positions), validate the supplied stop IDs belong to the tour and fail cleanly if the itinerary changed. Use least-privilege execution and restrict function grants. Avoid elevated security-definer functions unless justified and hardened.

### Access rules

RLS enabled on every application table. Authenticated users may only select/insert/update/delete their own rows (profiles use `id = auth.uid()`, other records use `owner_id = auth.uid()`); use both `USING` and `WITH CHECK` where appropriate. Restrict immutable identity/owner changes. Anonymous users have no access. Enforce same-owner referenced resources even for direct API requests. Storage bucket(s) are private, with owner-scoped policies for reads, inserts, updates and deletes. Validate note image references against authorized user paths on save/render. Never use a service-role key to bypass RLS in application code.

## 3. Local setup and configuration

Prerequisites: supported Node.js LTS, npm, Git, Codex, Supabase account/project by P1.3. GitHub private repository and Vercel account by deployment. Suggested Supabase region: Singapore if available. Do not require Docker or local PostgreSQL. Supabase CLI or dashboard SQL Editor may be used to apply reviewed migrations; provide exact steps for the chosen workflow.

`.env.example` must contain empty values:

```dotenv
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=
```

The owner copies this to `.env.local` and fills in the values from Supabase. Do not commit local environment files. P1.1/P1.2 must remain buildable without live Supabase credentials. For P1.3+, document required configuration, fail safely if absent, and never fall back to mock authentication in a deployed app. No database password, privileged key, or token in source files. Do not run migrations remotely without approval.

Use npm scripts for development and checks: `dev`, `build`, `start`, `lint`, `typecheck`, `format:check` (plus `format` if useful), and test scripts as introduced. Maintain a README covering setup, environment, migrations, account creation, commands, deployment and known limitations.

## 4. Milestones and acceptance criteria

### P1.1 — Project Setup

- [x] Inspect existing workspace and preserve all five project documents.
- [x] Initialize Next.js App Router + TypeScript strict + Tailwind CSS in the repository root. If scaffolding refuses a nonempty directory, use a temporary scaffold and merge safely; never delete instructions or overwrite user files.
- [x] Configure shadcn/ui, Lucide React, Geist Sans, ESLint and Prettier; add only needed dependencies. Initialize conventional feature folders, environment template, `.gitignore`, npm lockfile and README. Use a simple starter page.
- [x] Set up scripts and record actual Node/npm/package versions. Verify `npm run lint`, `npm run typecheck`, `npm run format:check`, `npm run build`; check `npm run dev` when possible.
- [x] No business features, real DB integration, or later-phase dependencies yet.

**Acceptance:** Clean local project runs at localhost and builds without live credentials; docs preserved; no secrets tracked. Report all actual checks and stop.

### P1.2 — UI Foundation

- [x] Implement semantic design tokens, responsive page layout, horizontal desktop header and mobile bottom navigation.
- [x] Build reusable TourCard, itinerary, stop/note rows, page headers, forms/dialog primitives, empty/loading/error states, and image placeholders.
- [x] Implement Explore, Tour Detail, Stop Detail, Note Detail, editor shell and login visual states with isolated synthetic fixtures. Use a development-only preview mechanism that cannot expose fixtures or fake auth in production; do not mix fixtures with runtime data access.
- [x] Review at 360/390/768/1024/1440px where tooling permits; verify mobile overflow, reading width, navigation, focus, safe areas and Vietnamese text. Capture screenshots for user review if possible.
- [x] Run relevant checks. Do not implement persistence or real authentication here.

**Acceptance:** User can inspect the editorial minimal UI on mobile and desktop without a Notion-style sidebar. Controls in preview are clearly identified as preview-only. Visual approval is a gate before P1.3.

### P1.3 — Database & Authentication

- [x] Add Supabase SDK/SSR and Zod; create server/browser clients, session handling and protected routes.
- [x] Create versioned migrations for profiles/tours/stops/tour_stops/notes, constraints, timestamps, indexes, RLS, and private storage setup/policies. Generate DB types and document account provisioning.
- [x] Implement login/logout and profile initialization. Remove or isolate development fixtures from runtime pages. Real auth cannot be bypassed by mock data.
- [x] Verify valid/invalid login, logout, protected routes, anonymous denial and cross-owner SELECT/INSERT/UPDATE/DELETE denial, including composite relations and storage. Use two test accounts with owner authorization; do not publish credentials.
- [x] Provide migration instructions if remote access or authorization is unavailable; report verification blockers and keep affected checklist items open.

**Acceptance:** Real authenticated session and private DB schema are verified; user A cannot access or link user B's data, even via direct API. No real internal material in fixtures.

### P1.4 — Tour & Stop Management

- [x] Implement real tour CRUD with validation, cover upload, counts and empty states.
- [x] Implement stop CRUD, own-stop selection, attach/detach and reusable-stop semantics.
- [x] Implement atomic reorder with accessible up/down buttons and deterministic rendering.
- [x] Implement safe deletion confirmations and image cleanup handling per Section 1.
- [x] Verify create/edit/delete, shared-stop reuse, reorder persistence, duplicate rejection, cross-owner denial, and shared-stop preservation in local SQL and mocked browser environments.
- [x] Install the approved reorder migration on the hosted target and verify privileges, RLS and migration history.
- [x] With separate fixture authorization, smoke-test the hosted Data and Storage API integration and verify cleanup.

**Acceptance:** A user manages actual itineraries on desktop/mobile; changes persist after reload. A failed reorder does not leave partial state.

### P1.5 — Guide Notes & Editor

- [x] Integrate Tiptap and safe rendering using compatible open-source extensions.
- [x] Implement note create/read/edit/delete, optional type, explicit save, unsaved-change protection and feedback.
- [x] Implement JSONB document persistence, derived plain text and safe authorized image uploads/refresh/cleanup.
- [x] Verify formatting, Unicode, image handling, save failure, reload, and a stale second tab with the local browser and SQL harnesses.
- [x] Verify that notes on reused stops appear through both associated tours, and check deletion and owner authorization locally.
- [x] Verify hosted note and private Storage behavior with two authorized test accounts and confirm fixture cleanup.

**Acceptance:** The user can write and save a formatted guide script on a laptop and read the same note online on mobile. No fake save status or unsafe content rendering.

### P1.6 — Testing & Deployment

- [x] Add Playwright flows for Auth, tour/stop/note CRUD and responsive checks. Retain the existing Node test runner for document validation, plain-text extraction and upload validation. Use isolated test data.
- [ ] Verify permissions and media authorization, error states, keyboard/touch accessibility, image limits and Vietnamese rendering. Check real mobile browsers if available and report gaps.
- [x] Run lint, typecheck, format check, tests and production build. Document results, blockers and known limitations.
- [x] Document Supabase setup, Storage, backup and recovery, and Vercel environment requirements. Plan confirmation is part of the deployment checklist.
- [ ] Prepare private GitHub repository/Vercel deployment. Commit/push, apply remote production migrations or deploy only with owner approval. Verify authenticated CRUD and denied unauthenticated access on the deployed URL if authorized; optional domain later.

**Acceptance:** Deployable, tested P1 release with reproducible setup and no unresolved critical security/data-loss issues. If deployment or external checks are blocked, explicitly mark them pending; do not mark the release fully verified.

## 5. Phase 1 exclusions

No global search, tags, bookmarks, view history, specialized templates, structured bilingual switch, vocabulary library, autosave, dedicated reading-mode controls, PWA installation, service worker, offline downloads or editing, AI, multi-user collaboration, team roles, native apps, booking/payment or microservices. A readable note page is required; the enhanced reading-mode feature belongs to P2. Private account isolation is required even though the initial use case is one user.

## 6. Progress tracker

| Milestone | Status | Verification / blockers |
|---|---|---|
| P1.1 | Verified | User approved. Local dev, clean install, lint, typecheck, formatting and production build passed without Supabase credentials. |
| P1.2 | Verified | Visually approved and committed. Build and navigation checks passed, including the routing follow-up. |
| P1.3 | Verified | Hosted and local checks passed. Owner approved and committed as `c3c8197`. |
| P1.4 | Verified | Hosted and local checks passed. Owner approved and committed as `e20f7a1`. |
| P1.5 | Verified | Hosted and local checks passed. Owner approved and committed as `aea76f6`. |
| P1.6.1 | Verified | Final pre-deployment review and local regression passed. Deployed and device checks remain pending. |
| P1.6 deployment | Not started | Separate approval required. |

Status values: Not started / In progress / Blocked / Ready for review / Verified. Only mark Verified after applicable acceptance criteria have been checked. Log user approval separately where required.

### Implementation log

Append an entry after each milestone: date, milestone, changes/files, commands and actual results, manual checks, decisions, blockers, and remaining work. Initial state: documentation prepared; no application code, remote setup, or tests performed yet.

#### 2026-12-08 · P1.1 Project Setup

- Added the static App Router starter in `src/app/`, conventional project directories, shadcn aliases and class helper, ESLint and Prettier configuration, npm scripts and lockfile, and local setup instructions in `README.md`. Added the empty Supabase template and verified Git ignores local environment files. The other four project documents match their committed contents.
- Verified with Node.js 24.23.0 LTS and npm 11.21.3 on macOS arm64. Selected Next.js 16.5.1, React and React DOM 19.3.1, TypeScript 5.9.3, Tailwind CSS and its PostCSS plugin 4.3.5, PostCSS 8.5.34, Geist 1.9.2, Lucide React 1.88.0, clsx 2.1.1, tailwind-merge 3.7.3, ESLint 9.39.5, eslint-config-next 16.5.1, eslint-config-prettier 10.1.9, and Prettier 3.10.2. Type definitions use Node 24.19.4, React 19.3.3 and React DOM 19.3.0. shadcn/ui is configured through `components.json` and local source.
- A clean `npm ci` passed from the lockfile using the cached packages. `npm run lint`, `npm run typecheck`, `npm run format:check` and `npm run build` passed. The build prerendered the home page with both Supabase environment variables unset.
- `npm run dev -- --hostname 127.0.0.1 --port 3000` served the home page with HTTP 200. Playwright verified the heading, main landmark, Geist font, favicon and absence of horizontal overflow at 360 × 800, 390 × 844, 768 × 1024, 1024 × 768 and 1440 × 900 CSS pixels. These were browser viewports. Physical devices were outside this check.
- Selected Webpack for development and builds after Turbopack failed to bind a local worker port. ESLint 9 remains necessary for the peer ranges of several plugins bundled with Next.js, and npm reports the major as deprecated. Disabled Next.js agent rule and upgrade generation to preserve the repository's existing agent instructions.
- Local review requires Node.js 24 LTS, `npm ci` and `npm run dev`. Supabase configuration is first needed in P1.3. P1.2 UI Foundation awaits the user's review and authorization.

#### 2026-12-08 · P1.2 UI Foundation

- User approved P1.1 and authorized P1.2. Implemented Explore, Tour Detail, Stop Detail, Note Detail, Note Editor (edit and new draft), and Login preview using the documented routes. Added shared desktop and mobile navigation, page containers and headers, breadcrumbs, tour cards, itinerary and note rows, reading layout, controls, a native discard dialog, and empty, loading, missing-page, error and cover fallback states.
- Centralized three sample tours, six reusable stops and eight guide notes in `src/features/preview/`. The preview is enabled by `npm run dev`. The login preview is read-only, and editor changes remain on screen with formatting and saving disabled. The production home shows the wordmark and tagline. The preview routes and cover endpoint return HTTP 404 in production.
- Added three original WebP cover illustrations in `src/features/preview/covers/` using built-in ImageGen. Prompts requested natural editorial travel photography with muted greens and warm earth tones, a clear focal point, and no text or graphics. The scenes were a boat under nipa palms on a Bến Tre canal, a shaded walkway in a coconut grove, and bicycles on a tropical village lane. The images depict generic settings for the sample itineraries.
- A clean `npm ci`, `npm run lint`, `npm run typecheck`, `npm run format:check`, and `npm run build` passed under Node.js 24.23.0 and npm 11.21.3 in a copy without local credentials. No dependencies were added.
- Playwright checked all six screens at 360 × 800, 390 × 844, 768 × 1024, 1024 × 768 and 1440 × 900. Checked horizontal overflow, Geist, reading width, bottom navigation clearance, simulated safe-area height, touch targets, keyboard focus and dialog focus restoration, the tour-to-note flow and shared-stop context, Vietnamese text, empty and missing-page states, and cover fallback. Physical-device and screen-reader checks are pending.
- Captured and reviewed screenshots at 1440 × 900 and 390 × 844. The individual screenshots and review sheets are in `artifacts/p1.2/` (Git-ignored). Run `npm run dev` for interactive review. P1.3 awaits visual approval.

#### 2026-12-08 · P1.2 routing follow-up

- The nine URLs in the original production smoke check were valid development preview URLs used as production isolation checks. The fixture loader and sign-in page have development guards, and the cover handler returns HTTP 404 outside development. The three cover files live outside `public/` and are served by the allowlisted development handler.

| URL from original smoke check | Development | Production |
|---|---|---|
| `/login` | 200 | 404 |
| `/tours/mekong-full-day` | 200 | 404 |
| `/stops/local-village` | 200 | 404 |
| `/notes/local-gardens-and-coconut-farming` | 200 | 404 |
| `/notes/local-gardens-and-coconut-farming/edit` | 200 | 404 |
| `/stops/local-village/notes/new` | 200 | 404 |
| `/preview-images/full-day.webp` | 200 | 404 |
| `/preview-images/half-day.webp` | 200 | 404 |
| `/preview-images/cycling.webp` | 200 | 404 |

- Reproduced an unrelated status defect in development. Five unknown dynamic URLs streamed the missing-page view with HTTP 200 because the handbook layout's Suspense fallback could start the response before the page validated the ID. Removed that boundary and added link-level pending feedback. Verified the indicator with a delayed navigation request.
- Rechecked 82 preview page URLs, including every valid tour-context variation, and all three WebP covers. All 85 returned HTTP 200 in development and HTTP 404 in production. Verified the cover responses' media type and WebP signature in development. The public home `/` and favicon `/icon.svg` returned HTTP 200 in both modes.
- Seven intentionally invalid URLs returned HTTP 404 in both modes. They were `/tours/missing`, `/stops/missing`, `/notes/missing`, `/notes/missing/edit`, `/stops/missing/notes/new`, `/preview-images/missing.webp`, and `/missing`. Playwright also confirmed the missing-page UI for the five invalid dynamic page URLs.
- Playwright navigation passed at 360 × 800, 390 × 844, 768 × 1024, 1024 × 768, and 1440 × 900. Lint, TypeScript, Prettier, and the production build passed using a copy without Supabase credentials. Visual approval remains pending.

#### 2026-12-08 · P1.3 Database & Authentication

- The user visually approved and committed P1.2 and authorized P1.3. Added Supabase JS 2.120.0, Supabase SSR 0.12.7, Zod 4.6.7 and the Next.js `server-only` marker. Cookie-based SSR refresh runs in `src/proxy.ts`, forwards refreshed cookies and uses private, non-cacheable responses. Server routes and sign-out verify token claims and sign-in validates submitted fields. The app uses only the publishable key. Login preserves the approved form, with a pending state and safe error messages. Account and the handbook home require a verified session. Fixture navigation, data and assets require `GUIDEBOOK_PREVIEW=1` in development. Production offers sign-in and a protected handbook shell, with content management reserved for subsequent milestones.
- The migration `supabase/migrations/20261208000000_handbook_foundation.sql` defines profiles, tours, stops, tour_stops and notes, a private `handbook-images` bucket with owner and path policies, timestamps and indexes. Composite foreign keys enforce ownership of referenced records. Deleting a tour cascades only to its itinerary links, while attached stops resist deletion. Account deletion requires clearing relational content and owned Storage objects first. The auth insert trigger and backfill create profile rows. The deferrable itinerary constraint supports the atomic reorder work planned in P1.4. Generated `src/types/database.ts` by introspecting the applied local migration with Supabase typegen.
- Applied the migration to disposable PostgreSQL via PGlite with minimal Auth and Storage schemas. Verified profile backfill and provisioning, anonymous database and media denial, two-role owner isolation, forbidden cross-owner references and reassignment, JSON shape checks, shared-stop preservation and private media row policies. The reusable SQL assertions are in `supabase/tests/handbook_rls.sql`. Hosted Data and Storage API isolation have yet to be tested.
- Lint, TypeScript, formatting and the production build passed. Eight environment validation cases passed, including missing, malformed and privileged-key inputs. At 390 × 844 and 1440 × 900, Playwright exercised the production build against an isolated Auth protocol endpoint using the real SDK, including invalid credentials, login, protected redirects, persistence on reload, refresh cookie rotation, forged-cookie rejection, sign-out and production fixture isolation. Explicit development preview navigation and its cover also passed. These were browser checks and local integration tests. The Auth endpoint used for successful flows was a test double.
- The hosted Auth settings endpoint responded and email auth was enabled. A synthetic invalid login was denied. Public signup was still enabled in the hosted project. Disable it in Authentication settings before applying the reviewed migration, then provision authorized accounts and verify valid hosted login, refresh, sign-out, and two-account Data and Storage API isolation. No hosted configuration, accounts, migrations, or schema were changed.

#### 2026-12-08 · P1.3 hosted migration

- Verified public signup and anonymous authentication were disabled, with Email and Confirm email enabled. Preflight found zero Auth accounts and no schema or migration-history conflicts. Supabase CLI 3.5.0 dry run listed only `20261208000000_handbook_foundation.sql` on `guidebook` (`nkembzvhhigkvfogfrrj`), which the CLI labels `production`. Applied that migration with the approved `supabase db push --remote --yes`. The CLI showed version `20261208000000` in both histories, and MCP independently confirmed the remote version.
- MCP verified all five application tables, 25 constraints, 14 indexes, five timestamp triggers and five owner-scoped RLS policies. It also verified the Auth insert trigger and profile function, and the private `handbook-images` bucket with its 5 MiB limit, JPEG/PNG/WebP allowlist and two owner/path policies. Auth and profiles both had zero rows. Runtime provisioning remains untested on the hosted project.
- Regenerated `src/types/database.ts` from the hosted `public` schema through Supabase MCP. The security advisor returned no findings. The performance advisor reported an uncovered `tour_stops_tour_id_owner_id_fkey` and six unused indexes, all informational. No schema changes were made in response.
- Lint and TypeScript checks passed. The formatting check flagged the CLI configuration at `supabase/config.jsonc` and generated link metadata at `supabase/.temp/linked-project.json`. Stopped at that failure as requested. The production build remains pending.
- Hosted acceptance still requires valid and invalid login, profile provisioning, session persistence and refresh, logout, protected redirects, and anonymous and cross-account checks through the Data and Storage APIs. Test account and fixture creation require separate approval.

#### 2026-12-08 · P1.3 post-migration verification

- Formatted `supabase/config.jsonc` and verified the parsed settings were identical before and after. Added Prettier exclusions for `supabase/.temp/` and `supabase/.branches/`, both already ignored by Git. Verified no files in either directory are tracked. The generated link metadata and migration file had identical checksums before and after. MCP still reports remote version `20261208000000`.
- `npm run lint`, `npm run typecheck`, `npm run format:check`, and `npm run build` all passed on Node.js 23.3.0. Type checking and the build emitted Node's experimental CommonJS/ESM interoperability warning. The project baseline remains Node.js 24 LTS.
- Reviewed the informational performance findings from the hosted advisor. The uncovered foreign key is `public.tour_stops.tour_stops_tour_id_owner_id_fkey` on `(tour_id, owner_id)`, referencing `public.tours (id, owner_id)`. The six indexes with no recorded use were `tours_owner_idx`, `stops_owner_idx`, `tour_stops_owner_idx`, `tour_stops_stop_idx`, `notes_owner_idx`, and `notes_stop_updated_idx`. The schema had just been applied and had no application data. Index definitions and hosted schema were preserved.
- Hosted acceptance is pending. Provision two temporary, confirmed test users in the authorized disposable project's **Authentication → Users** after approval. Store unique credentials in a password manager. Enter them directly in isolated browser sessions or inject them into a local test process via the secret store. Keep passwords and session tokens out of chat, command arguments, logs, and Git. See the README for the Auth, Data and Storage checks.

#### P1.3 hosted acceptance checks

- MCP confirmed project `nkembzvhhigkvfogfrrj`, migration `20261208000000`, and two confirmed Auth accounts with matching profiles named Test User A and Test User B. All four business tables and Storage objects were empty at preflight. Git ignores `.env.test.local`, and the file is untracked.
- Both accounts passed invalid-password rejection, valid login, authenticated reads of their own provisioned profiles, SDK session restoration, refresh-token rotation, and local sign-out. The initial label assertion failed because credential slot A belongs to profile B and slot B belongs to profile A. The rerun verified the two distinct accounts and both expected names. Credentials and tokens stayed inside the test process.
- Anonymous Data API reads returned HTTP 401 on all five application tables. The local production build returned HTTP 307 to `/login` for anonymous requests to `/` and `/account`. Lint, TypeScript, Prettier, and the production build passed on Node.js 24.23.0 LTS.
- Fixture-based CRUD, cross-owner and Storage checks were held because the README specifies a disposable hosted project and the linked target is labeled `production`. No fixtures were created and both accounts and profiles were preserved. Browser sign-in and post-sign-out navigation, the disposable local SQL suite, and the hosted write and Storage assertions were outside this run. P1.3 acceptance remains open.

#### P1.3 final hosted verification

- The owner authorized a one-time fixture-testing exception for the empty development project `guidebook` (`nkembzvhhigkvfogfrrj)), despite its CLI `production` label. The disposable-hosted-project requirement continues to apply to future fixture runs. MCP confirmed migration `20261208000000` and zero business and Storage rows before testing.
- The production build passed browser valid and invalid sign-in, protected navigation, reload persistence, sign-out, and redirects from `/` and `/account` after sign-out. Headless Chrome ran at 390 × 844 and 1440 × 900 CSS pixels, one isolated session per existing test account. SDK refresh-token rotation and profile reads passed in the preceding hosted checks.
- Using the publishable key and both users' authenticated UUIDs, verified owner create, read, update, and delete for tours, stops, itinerary links, and notes. Verified anonymous read denial, cross-owner read/insert/update/delete denial in both directions, rejection of cross-owner note and itinerary references, and preservation of a shared stop, its note, and its other itinerary link when deleting a tour.
- Verified private Storage upload, download, update and deletion for both owners. Verified anonymous and opposite-owner upload, download, update and deletion denial. The first run stopped on a Storage byte comparison, and cleanup returned the project to its empty baseline. The rerun used cache-busting downloads and verified the replacement bytes immediately after upload update and again after denied modification attempts.
- Cleanup used tracked synthetic row identifiers and object paths. MCP verified zero tours, stops, itinerary links, notes, or Storage objects, with both confirmed Auth users and profiles intact and migration history unchanged.
- The disposable `handbook_rls.sql` suite passed under PGlite using minimal Auth and Storage schemas. Lint, type checking, formatting, and the production build passed on Node.js 24.23.0 LTS. This verification used browser viewports and a disposable PostgreSQL harness. Physical devices and a local Supabase stack were outside this run.

#### 2026-12-08 · P1.4 Tour & Stop Management

- Replaced authenticated Explore, Tour Detail, and Stop Detail fixtures with Supabase Server Component reads. Added the reusable stop library and create/edit routes. Server Actions use the verified SSR session and validate inputs with Zod. The existing development preview and note preview remain isolated. Stop deletion is blocked while attached. Tour deletion retains the reusable stops and their notes.
- Added existing-stop selection, create-and-attach, detach confirmation, and accessible up/down controls. If stop creation succeeds but attach fails, the saved stop remains in the library and the UI reports the partial result. Under local-only approval, added `20261208000100_swap_itinerary_stops.sql`. The invoker-rights RPC checks ownership and expected adjacency, locks the tour and affected itinerary rows, and swaps both positions in one statement. The linked database was outside the migration and test scope.
- Cover writes validate size and image signatures. Signed URLs are generated on authenticated reads, and replacement or removal keeps the previous object until the database change succeeds. Tour and stop edits guard against stale versions. Cleanup targets only managed, unreferenced covers and reports ambiguous outcomes. README describes recovery and the production request-size decision.
- Node.js 24.23.0 LTS passed lint, type checking, Prettier, and the production build. Both `handbook_rls.sql` and `itinerary_reorder.sql` passed against disposable PGlite with the two migrations. SQL checks included owner isolation, duplicate itinerary links, attached-stop deletion denial, stop and note preservation, a densely numbered swap, and stale/nonadjacent swaps. No multi-connection database stress test was performed.
- Headless Chrome exercised Tour and Stop CRUD, shared stops, detach, reorder and reload, a stale second-tab reorder, anonymous redirects, invalid title and image input, oversized file feedback, WebP upload/replacement/removal, a simulated database rejection preserving the existing cover, and cancel-first confirmation focus. The browser used the production build with loopback Auth, Data, and Storage doubles. Checked Explore, Tour Detail, Stop Library, and Edit Tour at 360 × 800, 390 × 844, 768 × 1024, 1024 × 768, and 1440 × 900 with no horizontal overflow. Desktop and mobile screenshots are in `artifacts/p1.4/`.
- Pending review includes the local migration and screenshots. Hosted application of the reorder function, authorized hosted Data/Storage smoke tests, physical devices, and screen-reader testing remain pending. No hosted fixtures were created. P1.5 has not started.

#### 2026-12-08 · P1.4 hosted migration and cover-limit verification

- Reviewed the reorder SQL and the rollback suite. One statement swaps both positions using the existing deferrable unique constraint. The owner check, invoker rights, empty search path and explicit execution grants preserve RLS. On disposable PostgreSQL 17.12, both SQL suites passed. Six two-session checks passed for concurrent swaps, append racing reorder, detach racing reorder in both orders, append collision and retry, and rollback releasing the next reorder.
- Supabase CLI dry run listed only `20261208000100_swap_itinerary_stops.sql` for the approved `guidebook` target (`nkembzvhhigkvfogfrrj`). Applied only that migration with `supabase db push --remote --yes`. CLI and MCP both confirmed `20261208000000` and `20261208000100`. MCP verified that the function body matches the reviewed SQL, authenticated API sessions can execute it, and `anon`, `PUBLIC`, and `service_role` cannot. RLS and the unique-position constraint remained enabled. Regenerated TypeScript database types from the hosted schema.
- Security advisor flagged disabled Auth leaked-password protection. Performance advisor reported the existing composite `tour_stops_tour_id_owner_id_fkey` without a covering index. No Auth settings or indexes changed.
- Reduced the app cover limit to 3 MiB and the Server Action body limit to 4 MiB. Hosted Storage remains private with its 5 MiB limit. The Node.js 24.23.0 LTS lint, type check, format check and production build passed. The loopback browser regression passed valid WebP uploads, client and server rejection at 3 MiB plus one byte, signature rejection, injected upload and database failure recovery, replacement, removal and cleanup. The five requested viewports passed the no-overflow checks again.
- Hosted catalog verification used read-only inspection. No hosted test accounts, records or objects were created. Live integration smoke tests require separate fixture authorization. P1.5 remains unstarted.

#### P1.4 hosted smoke-test preflight

- Read-only MCP checks confirmed project `nkembzvhhigkvfogfrrj`, migration versions `20261208000000` and `20261208000100`, zero business rows and zero Storage objects, and the private 5 MiB bucket. Git ignores the local test credential file, which is present and untracked.
- The project had three Auth accounts and three profiles. The account/profile check found zero confirmed, non-anonymous users with the previously approved test display names. The hosted run stopped before loading credentials or creating fixtures. The one-time authorization was unused and is closed for this run. Reconcile the two approved test identities before authorizing another hosted smoke test. P1.4 remains ready for review with hosted smoke testing pending.

#### P1.4 final hosted smoke test

- The owner approved a fresh, one-time exception for synthetic fixtures on `guidebook` (`nkembzvhhigkvfogfrrj`). Reconfirmed both migration versions and an empty business and Storage baseline. Used only the two approved accounts, verified through authenticated email, distinct UUIDs, confirmed status and their own profile reads. The third account was outside the sign-in and mutation scope.
- The first browser attempt exposed a multipart case where an unselected optional cover arrived as an empty file. Fixed the Server Action to treat an empty multipart file as no upload and made the file picker reject a selected empty file. The final hosted run verified tour creation with and without a cover.
- A local production build connected to hosted Supabase passed Tour and Stop CRUD, reload persistence, exact stop/note counts, attach and detach behavior, attached-stop deletion denial, and shared-stop and note preservation after tour deletion. In two tabs running headless Chrome at 390 × 844, simultaneous reorder attempts produced one success and one stale-order response. Reloading each tab showed identical persisted ordering.
- With the publishable key and each authenticated session, checked cross-owner read, insert, update and delete denial in both directions, cross-owner itinerary foreign keys, and cross-owner and anonymous reorder denial. Anonymous business-table reads were denied. Covers passed hosted signature and 3 MiB limit checks, signed delivery, unsigned anonymous denial, cross-owner download and signing denial, replacement, removal, and object cleanup. Signed links delivered the image without an Auth session, as expected for a bearer link.
- Tracked synthetic row IDs, link keys and uploaded object paths. The final run cleaned up three tours, four stops, two notes, five itinerary links, and all tracked covers. Retried attempts were cleaned before continuing. MCP confirmed zero business rows or Storage objects, both migration versions unchanged, and all three accounts and profiles preserved. The one-time fixture exception expired with this run.
- On Node.js 24.23.0 LTS, lint, TypeScript, formatting, and production build passed. Both SQL suites and six concurrency checks passed on disposable PostgreSQL 17.12. Vercel deployment verification, physical-device checks, screen-reader testing, and owner visual review remain outstanding. The leaked-password protection warning and uncovered composite foreign key remain documented. No Auth settings, indexes, or schema were changed.

#### 2026-12-08 · P1.5 Guide Notes & Editor

- Confirmed P1.1 through P1.4 are complete and the working tree started clean. Replaced the authenticated note stubs with stop-owned lists, create/edit screens, a reader and confirmed delete. Stop and tour context are validated for navigation. Linked tour and stop counts refresh after mutations. Previous/next note navigation remains in Phase 2 under the roadmap.
- Added open-source Tiptap 3.35.2 packages. Validated bounded JSON against supported node and mark attributes and the editor schema, derived Unicode plain text, and rendered with React elements. Server Actions verify ownership and require the saved revision for edit and delete. Failed saves retain the draft. Cancel, internal links, and ordinary browser Back prompt on dirty drafts, and the editor registers the browser unload prompt. Native unload behavior remains browser-controlled.
- Draft images are local previews until Save. One 3 MiB file travels per upload with server signature checks. The 4 MiB Server Action and 5 MiB bucket limits remain unchanged. Each save copies staged files to unique owner-scoped paths before committing the note. Saved JSON carries stable paths. Reads use signed URLs. Failed writes preserve previously saved image references, and cleanup protects shared saved references. Uncertain outcomes and abandoned staging files may need the README recovery procedure.
- Node.js 24.23.0 LTS passed lint, TypeScript, Prettier, production build and four note validation tests. Both existing SQL regression suites and the six itinerary concurrency checks passed on disposable PostgreSQL 17.12. The browser used the production build and a loopback-only mock for Supabase Auth, Data and Storage.
- Headless Chrome passed create/read/edit/delete, Vietnamese text and marks, checklist and table rendering, undo/redo, unsafe link rejection, private image rendering, oversized and invalid-signature rejection, canceled drafts, upload and save failure recovery, stale saves, forged cross-owner action denial, reload, shared counts, and reference-safe image cleanup. Checked 360 × 800, 390 × 844, 768 × 1024, 1024 × 768, and 1440 × 900. Reviewed desktop and mobile captures for the list, editor, reader, image dialog, and discard confirmation in `artifacts/p1.5/`.
- No schema changes or hosted fixtures. Hosted two-account note and Storage copy/sign/delete checks require separate authorization. Physical-device, screen-reader, and Vercel verification remain pending. P1.6 has not started.

#### P1.5 final hosted integration

- The owner authorized a one-time exception on `guidebook` (`nkembzvhhigkvfogfrrj`). Verified the two test identities by authenticated email, distinct UUIDs and confirmed status. Verified own profile reads and that Git ignores the untracked local test credential file. The project started with zero business rows and Storage objects. The personal account was outside the sign-in and mutation scope.
- The local production build connected to hosted Supabase passed note creation, reading, editing and confirmed deletion, JSON round-trip fidelity, English and Vietnamese `content_text`, reload, shared-stop visibility and count changes across two tours. Browser checks exercised formatting, a rejected unsafe link and unsaved-change protection. The two-tab stale attempt retained its draft and preserved the saved note and images.
- The publishable key and each user's real session verified owner access and mutations, anonymous denial, cross-owner read/insert/update/delete denial and foreign stop references. Anonymous and cross-owner browser routes and forged note Server Actions were denied. Hosted SQL was used for aggregate preflight and cleanup verification only.
- Valid JPEG, PNG and WebP passed separate uploads, private copy, signed delivery, and stable paths in JSON. Unsigned anonymous reads and anonymous signing were denied, as were cross-owner reads and signing in both directions. Invalid signatures and files above 3 MiB were rejected. Replacement and removal cleaned unreferenced images, while both browser deletion cases preserved any existing reference until it was removed. An injected failure interrupted only the run's synthetic note write after real Storage upload and copy. The old note and images remained, and the new objects were cleaned up.
- Initial attempts encountered timeouts. A larger valid PNG did not finish during the test window, while a compact valid PNG passed. One staging object appeared after a timed-out attempt's first cleanup. Its exact manifest path was matched and removed through the authenticated owner's Storage API. Targeted retries covered the remaining save and deletion cases. The final MCP check showed zero tours, stops, itinerary links, notes, or Storage objects, both migration versions unchanged, all three accounts and profiles preserved, and the private bucket still at 5 MiB.
- Node.js 24.23.0 LTS passed lint, type checking, formatting, production build, and four note-content/upload tests. Both SQL suites and six concurrency checks passed on disposable PostgreSQL 17.12. The final hosted browser checks used local Chrome at mobile and desktop viewports. Physical-device, screen-reader, Vercel and near-limit hosted upload success remain outside this verification. The one-time hosted fixture exception expired at the end of this run. No schema or Auth settings changed.

#### P1.6.1 Production Readiness

- Confirmed P1.1 through P1.5 were verified and committed. Read-only Supabase MCP confirmed both migration versions, owner RLS, private Storage, and the authenticated invoker-only reorder function. The Auth advisor still flags disabled leaked-password protection. The performance advisor still flags `tour_stops_tour_id_owner_id_fkey`. Existing tour-leading indexes cover tour lookup. No index migration is justified without representative workload evidence.
- Hardened SSR session cookie attributes and security headers. Batched Explore cover signing and made saved-image reference scans use keyset pagination. The existing Storage, Server Action and application limits remain 5 MiB, 4 MiB and 3 MiB respectively. Storage operations now have separate deadlines for image writes and other requests. Late results retain the draft or previous saved image and provide actionable recovery feedback.
- Node.js 24.23.0 LTS passed lint, TypeScript, Prettier, a production build without Supabase credentials, and all four note-content and image validation tests. The npm dependency audit returned zero vulnerabilities. Both SQL regression suites and six itinerary concurrency checks passed on disposable PostgreSQL 17.12. A local synthetic backup rehearsal restored the data, history, grants, RLS and Storage metadata, with a separate file-copy verification.
- All four Playwright suites passed on an isolated production build with Chromium and a loopback Supabase double. Coverage includes Auth and session refresh, Tour and Stop CRUD, shared stops, stale reorder, Note CRUD, bilingual content, image lifecycle and replacement failures, stale edits, dirty-draft guards, and authorization. Cover and note uploads accepted and rendered a 3,134,998-byte PNG. The delayed upload test preserved the saved image and reproduced a late staging object for reconciliation.
- At 360 × 800, 390 × 844, 768 × 1024, 1024 × 768 and 1440 × 900, responsive checks passed. Axe reported no A/AA violations on the checked screens and dialogs. Keyboard dialog focus, mobile navigation targets and page bounds passed. Local encoded JavaScript measured 161,451 bytes for Explore and 339,231 bytes for the note editor.
- See the [production readiness and recovery runbook](docs/production-readiness.md) for deployment and recovery. No hosted fixtures, migrations, Auth changes, or deployment. Near-limit hosted and Vercel upload performance, deployed HTTPS behavior, managed restore, physical devices and manual screen readers are pending. Prior hosted fixture authorizations have expired.

#### P1.6.1 final pre-deployment review

- Verified the server-only session flow. Sign-in and sign-out use Server Actions, the request proxy refreshes sessions and forwards refreshed cookies, and protected reads and mutations verify claims server-side before RLS or explicit owner checks. Removed the unused browser Supabase helper. Chrome verified HttpOnly, Secure, SameSite=Lax, cookie refresh, reload, sign-out and denial with forged cookies.
- Hid the development preview image endpoint from the production route manifest while retaining the development preview. A clean build and the loopback production build were scanned for mock records, preview image traces, credential markers and local test environment references. The application log review and test output showed no secrets or session tokens. The Git index was empty and both local environment files were ignored and untracked.
- Switched private images to same-origin authenticated downloads with browser and CDN no-store headers. Each request verifies the owner and uses the authenticated Storage API with RLS. The browser receives no signed bearer URLs. Browser checks covered no-store on private HTML, React Server Component payloads, Server Actions and media, plus successful owner reads and denied anonymous and foreign-path requests.
- The 30-second upload/copy limit bounds each outbound wait. Tests reproduced an upstream object arriving after the app timed out, and confirmed that the saved image and draft survived. Retrying uses new object paths. Immediate cleanup is best-effort, and late or ambiguous writes can require reference-checked reconciliation. The [runbook](docs/production-readiness.md) covers recovery and aggregate save duration.
- Ready for deployment approval. Actual Vercel HTTPS, CDN behavior, near-limit hosted uploads and multi-image runtime, and physical-device and screen-reader checks remain pending. No deployment or hosted changes were made.
