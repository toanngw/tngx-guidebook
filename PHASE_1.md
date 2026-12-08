# Phase 1 — Foundation & Core MVP

**Status:** In progress.\
**Release target:** v0.1 — private online guidebook.  
**Current milestone:** P1.2 is ready for visual review. P1.3 awaits approval.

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
- Support optional cover images and inline note images in private Supabase Storage. Allow JPEG, PNG and WebP, with a proposed limit of 5 MiB per image; reject unsupported content/oversize files. Validate content/type rather than trusting extension alone. Use unique owner-scoped object paths. Persist object references, not signed URLs. Refresh authorized URLs as needed.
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

- [ ] Add Supabase SDK/SSR and Zod; create server/browser clients, session handling and protected routes.
- [ ] Create versioned migrations for profiles/tours/stops/tour_stops/notes, constraints, timestamps, indexes, RLS, and private storage setup/policies. Generate DB types and document account provisioning.
- [ ] Implement login/logout and profile initialization. Remove or isolate development fixtures from runtime pages. Real auth cannot be bypassed by mock data.
- [ ] Verify valid/invalid login, logout, protected routes, anonymous denial and cross-owner SELECT/INSERT/UPDATE/DELETE denial, including composite relations and storage. Use two test accounts with owner authorization; do not publish credentials.
- [ ] Provide migration instructions if remote access or authorization is unavailable; report verification blockers and keep affected checklist items open.

**Acceptance:** Real authenticated session and private DB schema are verified; user A cannot access or link user B's data, even via direct API. No real internal material in fixtures.

### P1.4 — Tour & Stop Management

- [ ] Implement real tour CRUD with validation, cover upload, counts and empty states.
- [ ] Implement stop CRUD, own-stop selection, attach/detach and reusable-stop semantics.
- [ ] Implement atomic reorder with accessible up/down buttons and deterministic rendering.
- [ ] Implement safe deletion confirmations and image cleanup handling per Section 1.
- [ ] Verify create/edit/delete, attach shared stop to two tours, reorder persistence, duplicate rejection, cross-owner denial, and tour deletion preserving shared stops.

**Acceptance:** A user manages actual itineraries on desktop/mobile; changes persist after reload. A failed reorder does not leave partial state.

### P1.5 — Guide Notes & Editor

- [ ] Integrate Tiptap and safe rendering using compatible open-source extensions.
- [ ] Implement note create/read/edit/delete, optional type, explicit save, unsaved-change protection and feedback.
- [ ] Implement JSONB document persistence, derived plain text and safe authorized image uploads/refresh/cleanup.
- [ ] Verify headings, formatting, links, lists, tables, checklist items, images, Vietnamese content, save failure and reload on a second device/session.
- [ ] Verify notes on reused stops appear in all associated tours; deletion and authorization work as specified.

**Acceptance:** The user can write and save a formatted guide script on a laptop and read the same note online on mobile. No fake save status or unsafe content rendering.

### P1.6 — Testing & Deployment

- [ ] Add focused Vitest unit tests (validation, plain-text extraction, pure helpers) and Playwright flows (auth, tour/stop/note CRUD, responsive checks). Use isolated test data; never destructive production tests.
- [ ] Verify permissions and media authorization, error states, keyboard/touch accessibility, image limits and Vietnamese rendering. Check real mobile browsers if available and report gaps.
- [ ] Run lint, typecheck, format check, tests and production build. Document results, blockers and known limitations.
- [ ] Document Supabase migration/configuration, redirect URLs if used, signup restriction, storage and Vercel environment variables. Check hosting plan terms and backup options; do not assume free commercial hosting.
- [ ] Prepare private GitHub repository/Vercel deployment. Commit/push, apply remote production migrations or deploy only with owner approval. Verify authenticated CRUD and denied unauthenticated access on the deployed URL if authorized; optional domain later.

**Acceptance:** Deployable, tested P1 release with reproducible setup and no unresolved critical security/data-loss issues. If deployment or external checks are blocked, explicitly mark them pending; do not mark the release fully verified.

## 5. Phase 1 exclusions

No global search, tags, bookmarks, view history, specialized templates, structured bilingual switch, vocabulary library, autosave, dedicated reading-mode controls, PWA installation, service worker, offline downloads or editing, AI, multi-user collaboration, team roles, native apps, booking/payment or microservices. A readable note page is required; the enhanced reading-mode feature belongs to P2. Private account isolation is required even though the initial use case is one user.

## 6. Progress tracker

| Milestone | Status | Verification / blockers |
|---|---|---|
| P1.1 | Verified | User approved. Local dev, clean install, lint, typecheck, formatting and production build passed without Supabase credentials. |
| P1.2 | Ready for review | Build and navigation checks passed without credentials. Verified 85 preview URLs and seven missing URLs in both modes. Visual approval pending. |
| P1.3 | Not started | — |
| P1.4 | Not started | — |
| P1.5 | Not started | — |
| P1.6 | Not started | — |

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
