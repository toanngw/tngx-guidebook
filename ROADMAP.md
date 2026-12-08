# guide. — Development Roadmap

Three sequential phases: **Build → Enhance → Optimize**. Each phase produces a usable release. The estimates below are planning assumptions for one developer, not deadlines or guarantees; integration, manual review and real-device testing may take longer. The active scope is controlled by the user and `PHASE_1.md`.

## Phase 1 — Foundation & Core MVP (v0.1)

Indicative effort: 7–10 development days.

Goal: a private, responsive online application that supports creating tours, arranging reusable stops, and writing/reading guide notes.

| Milestone | Scope | Exit condition |
|---|---|---|
| P1.1 Project Setup | Scaffold Next.js, TypeScript, Tailwind, shadcn/ui, tooling, environment template, structure | Local development server and build work |
| P1.2 UI Foundation | Design tokens, responsive navigation, tour collection, itinerary, stop/note screens, editor shell, login UI; isolated fixtures | Desktop/mobile UI ready for user review |
| P1.3 Database & Authentication | Supabase clients, versioned migrations, ownership/RLS, session management | Login works; cross-account access is denied |
| P1.4 Tour & Stop Management | CRUD, covers, reusable stops, itinerary ordering | Real tour itineraries can be managed and persisted |
| P1.5 Guide Notes & Editor | Note CRUD, Tiptap, explicit save, private inline images | Notes can be authored and read on multiple devices online |
| P1.6 Testing & Deployment | Validation, test coverage, accessibility, security, deployment readiness | Online MVP verified; deploy only with owner approval |

Detailed implementation and acceptance criteria: `PHASE_1.md`.

**Definition of done:** An authorized user can sign in, create a tour, add/reuse/reorder stops, create/edit notes with images, and read them on a phone with internet access. Production data remains private. A deployable build and setup instructions exist; actual Vercel deployment is contingent on user authorization and access.

## Phase 2 — Knowledge & User Experience (v0.2)

Indicative effort: 5–7 development days.

Goal: a specialized knowledge handbook, not just a generic notes application.

- Structured note templates: Guide Script, Cultural Knowledge, Vocabulary, Guest Q&A, Operation. Introduce bilingual English/Vietnamese fields or sections; define a safe migration of Phase 1 rich-text content with no data loss. No automatic translation in scope.
- Global search across tours, stops, note title/body; Vietnamese Unicode and accent-insensitive matching where feasible. Tags and filters by tour, type and topic.
- Bookmarks, recent reading history, related notes, My Notes and Vocabulary Library. Vocabulary entries support word/phrase, IPA, meaning, example and note association.
- Debounced autosave with visible save status, stale-write/conflict handling and unsaved-change safeguards; explicit save fallback.
- Dedicated reading mode, font-size options, language switch when translations exist, previous/next notes, keyboard shortcuts, refined loading and error states.
- Expand navigation: Explore, My Notes, Saved, account/profile, search access; Vocabulary and Settings reachable without adding a persistent sidebar.
- Expand relational model as necessary (`tags`, `note_tags`, `bookmarks`, `reading_history`, `vocabularies`, structured note data/attachment metadata). RLS and migration tests remain mandatory. Reuse existing image metadata model where suitable.

**Definition of done:** A user can search for `coconut`, find relevant notes, read structured bilingual content, review vocabulary, bookmark notes, and resume reading. Existing Phase 1 content remains intact. Test save/conflict behavior and Vietnamese search.

## Phase 3 — PWA, Offline & Production (v1.0)

Indicative effort: 5–7 development days.

Goal: reliable mobile field use with intermittent connectivity.

- Web App Manifest, app icons, standalone installation, platform-specific installation guidance, service worker and update handling.
- Explicit download/remove of entire tours and their notes/images into IndexedDB (Dexie.js) and Cache Storage; an offline-capable application shell. Support offline reads/search for downloaded content, not edits.
- Last sync timestamp, online/offline indicator, cache versioning, refresh/download recovery, storage usage/error states, and clear stale data indicators. Shared stops must not be removed from other downloaded tours accidentally.
- Separate authenticated caches by user; clear downloaded data and relevant caches on logout/account change. Explain limits of browser storage and local data exposure; no promise of permanent offline availability or remote revocation while disconnected.
- Optimize images, database indexes/queries, PostgreSQL search, loading/caching and responsive performance. Never put private data in shared public caches.
- Broaden Vitest/Playwright coverage, verify PWA installation and actual airplane-mode behavior on supported Android/iOS browsers, test failed downloads, logout cleanup and update behavior. Verify backup/recovery options for the selected hosting plan.
- Production hardening, documentation and deployment; optional `guidebook.tngx.space` configuration after owner approval.

**Definition of done:** An authorized user can install/open the application, download a tour online, reopen the app without internet, read/search downloaded notes and images, and remove local data. Online refresh and logout cleanup are verified on supported test devices. Document platform limitations and outstanding checks.

## Scope matrix

| Capability | P1 | P2 | P3 |
|---|---|---|---|
| Responsive editorial UI + private auth | Yes | Improve | Harden |
| Tour/stop/note CRUD + rich text + images | Yes | Improve | Harden |
| Structured bilingual notes, templates | — | Yes | Offline read |
| Search, tags, bookmarks, vocabulary | — | Yes | Offline search subset |
| Autosave, reading history, reading mode | — | Yes | Improve |
| Installable PWA, offline downloads | — | — | Yes |
| Offline editing, teams, AI, flashcards, booking/payment | — | — | — |

## Release gates

At the end of each milestone, review results, tests and security, resolve blockers, and update status before asking the user for the next milestone. Git commits/pushes and remote deployments need explicit authorization. Use P1.2 for a dedicated visual review before integrating data. Do not expand the scope silently. Create detailed Phase 2/3 specifications when those phases are authorized; this roadmap is their planning boundary, not permission to implement them now.
