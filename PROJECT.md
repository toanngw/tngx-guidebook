# guide. — Product and Architecture

**Tagline:** Your personal field handbook.

**Product:** A private, responsive digital handbook for a tour guide to prepare, organize, and quickly retrieve tour knowledge and operational notes on a laptop or phone.

**Design:** Editorial Minimalism + Modern Travel App. Not a Notion clone, public travel marketplace, booking application, or admin dashboard.

## 1. Product goals

- Quick access to reliable tour information during real trips.
- Reusable knowledge organized by tour itinerary and activity rather than a folder tree.
- Comfortable desktop authoring and mobile reading, including outdoor use.
- A single codebase, simple deployment, low operating costs, and maintainable code.
- Private by default. Start with personal use, with a data model that can support isolated accounts without implementing team features.

The initial user is a tour guide in the Mekong Delta. Example topics include coconut processing, local gardens, family burial traditions, coconut candy, lunch procedures, nipa palms, traditional fishing, and sailboat preparation. These examples are illustrative, not verified company itineraries or permission to publish internal material.

## 2. Information architecture

```text
Tour collection
  └── Tour detail (ordered itinerary)
        └── Stop / activity (reusable across tours)
              └── Guide note (one or more notes per stop)
```

- A **tour** is a tour type or itinerary, not an individual scheduled booking. It has a title, optional description, cover and duration label.
- A **stop** is a reusable location or activity. It is owned by the user, not duplicated for every tour.
- A **tour stop** is the relationship between a tour and a stop, including position in the itinerary. The same stop can belong to several tours owned by the same user. For P1, a given stop appears at most once in a tour.
- A **note** belongs to a stop and may be read through every tour containing that stop. Notes are ordered predictably. A change to a shared stop/note is visible in all of its tour contexts.
- In P1 notes have a title, optional type and one rich-text body; users may manually write both English and Vietnamese in the body. Phase 2 adds structured bilingual content and specialized templates. Do not implement those editors in P1.

Planned note types: Guide Script, Cultural Knowledge, Vocabulary, Guest Q&A, Operation. Use stable machine identifiers (`guide_script`, `cultural_knowledge`, `vocabulary`, `guest_qa`, `operation`, optionally `general`) and readable labels. In P1 a type is only lightweight metadata; use `general` by default.

## 3. Approved technology stack

| Layer | Technology |
|---|---|
| Application | Next.js App Router + TypeScript (strict) |
| Styles/components | Tailwind CSS + shadcn/ui |
| Typography/icons | Geist Sans + Lucide React |
| Server logic | Server Components for reads, Server Actions for mutations; Route Handlers when justified |
| Cloud backend | Supabase PostgreSQL, Auth, Storage |
| Supabase clients | `@supabase/supabase-js`, `@supabase/ssr` |
| Validation | Zod |
| Rich-text editor | Tiptap core/open-source extensions |
| Package manager | npm, committed `package-lock.json` |
| Offline (P3) | Service worker, Cache Storage, IndexedDB + Dexie.js |
| Testing | Vitest, Playwright; introduce focused tests progressively |
| Hosting/source control | Vercel, private GitHub repository |

Use supported Node.js LTS and compatible stable packages. Record the versions actually selected during setup. No separate Java/Express service, ORM, Redis, Kafka, Docker requirement, Kubernetes, or microservices for MVP.

## 4. Architecture

```text
Desktop browser / mobile browser / installed PWA (P3)
                  |
                HTTPS
                  |
Next.js (Vercel)
  - React UI and Server Components
  - authenticated Server Actions + Zod validation
  - Supabase clients with the user's session
                  |
Supabase: Auth + PostgreSQL with RLS + private Storage

P3 only: browser service worker + IndexedDB/Cache Storage
         for explicit offline tour downloads (read-only)
```

Supabase is the source of truth. P1/P2 are online-first. P3 caches explicitly selected tours on the user's device and refreshes cached content when online; no offline writes. Server/client authentication boundaries must follow the installed framework and Supabase versions.

Recommended feature-oriented structure (adjust minimally if the starter generates another conventional layout):

```text
src/
  app/                  # routes, layouts, error/loading states
    (auth)/
    (app)/
  components/           # shared UI, layout, navigation
    ui/
  features/             # tours, stops, notes, auth, uploads
  lib/                  # Supabase clients, shared validation/helpers
  types/                # generated database types and shared types
supabase/
  migrations/
public/
```

## 5. Core screens and navigation

P1: Login, Explore, Tour Detail, Stop Detail, Note Detail, Note Editor, tour and stop creation/edit flows, and basic account/logout access. Desktop horizontal header; mobile bottom navigation. P2 adds My Notes, Search, Saved, Vocabulary and expanded settings. P3 adds downloads management and install guidance. Never show active navigation to unfinished features.

Suggested P1 routes: `/login`, `/`, `/tours/new`, `/tours/[tourId]`, `/tours/[tourId]/edit`, `/stops/[stopId]`, `/notes/[noteId]`, `/notes/[noteId]/edit`, `/stops/[stopId]/notes/new`. Optional contextual links such as `?tourId=` must be validated and used only for navigation, never authorization. Forms/dialogs may replace separate routes when appropriate. Keep routes predictable.

## 6. Data and privacy principles

- Supabase Auth manages identities; application `profiles` references `auth.users`.
- Personal, owner-scoped records; never share data merely because a user is authenticated. Restrict registration to an owner-provisioned account for the initial release. Avoid public signup and anonymous access.
- Private storage and explicit access controls. Use signed URLs or authenticated retrieval; persist stable object paths, not expiring signed URLs.
- Store Tiptap document JSON as PostgreSQL `jsonb` with a derived plain-text field for future search. Preserve Vietnamese Unicode/diacritics. Never accept an arbitrary HTML payload and render it unsanitized.
- Keep relational constraints and migrations in source control; destructive actions require confirmation. See `PHASE_1.md` for exact initial data model and deletion semantics.
- Real company data is not included in fixtures or repository. The owner must have authorization to store internal company material in cloud services or offline device caches.

## 7. Non-functional requirements

Responsive at 360px and up, keyboard accessible, usable on touch devices, clear error states, reasonable loading performance, semantic markup, readable bilingual content, no unnecessary dependencies, safe data handling and reproducible setup. Target WCAG 2.2 AA where applicable. Test actual user flows, not only compilation.

## 8. Deployment and scope

P1 ends with a deployable online MVP on Vercel; actual deployment requires the owner's approval and account access. Proposed domain: `guidebook.tngx.space` (optional; use the assigned Vercel URL first). Supabase/Vercel plans must be appropriate to actual usage and commercial terms; do not assume free hosting is permitted for company use.

Long-term phases are defined in `ROADMAP.md`. Team management, shared workspaces, AI features, flashcards, offline editing, booking/payment, native apps, analytics dashboards, and microservices are explicitly excluded from this plan.
