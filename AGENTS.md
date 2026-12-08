# AGENTS.md — guide.

Repository instructions for Codex and other coding agents.

## 1. Required reading and scope

Before making changes, read `PROJECT.md`, `DESIGN_SYSTEM.md`, `ROADMAP.md`, and `PHASE_1.md` in the repository root. Inspect existing code, package scripts, Git status, and any more specific `AGENTS.md` files in the directories being edited.

- Implement only the milestone explicitly requested by the user. The initial authorized milestone is determined by the user's prompt, not by this file.
- Do not begin the next milestone automatically. Do not implement Phase 2 or 3 features while working on Phase 1.
- If requirements conflict, follow the user's latest explicit instruction; otherwise use `PHASE_1.md` for current scope, `DESIGN_SYSTEM.md` for UI, and `PROJECT.md` for product/architecture. If a material conflict remains, flag it rather than silently changing the product.
- Do not change the approved stack, product structure, branding, or visual direction without approval. Small implementation decisions are allowed; explain important ones in the completion summary.

## 2. Working procedure

1. Inspect the workspace and current milestone status; preserve existing user changes.
2. Provide a concise implementation plan and identify dependencies or manual setup needed.
3. Implement the smallest coherent solution within scope. Maintain working behavior and avoid speculative abstractions.
4. Run applicable lint, formatting checks, TypeScript checks, tests, and production build. Fix failures caused by your changes.
5. Review responsive behavior, accessibility, error states, and security relevant to the milestone. Use a browser when available; report exactly which viewports/devices were actually checked.
6. Update the milestone checklist and implementation log in `PHASE_1.md`. Mark tasks complete only when verified. Identify pending manual work and any unverified acceptance criteria.
7. Summarize changes, files, commands/results, blockers, and the next milestone. Stop and wait for the user's instruction.

Do not claim a test, migration, deployment, or device check succeeded unless it actually ran successfully. Do not commit, push, deploy, provision paid resources, or change a remote database without explicit authorization. Never discard user edits or run destructive Git commands. If Git is not initialized, report it or initialize only as authorized by the current setup task.

## 3. Engineering standards

- Next.js App Router, TypeScript strict mode, npm, Tailwind CSS, shadcn/ui, Lucide React, Geist Sans, Supabase, Zod, Tiptap; add each dependency when needed. Use compatible stable releases, commit the npm lockfile, and record selected versions. Do not invent version numbers.
- Prefer Server Components for reads and Server Actions for mutations. Use Client Components for actual interactive behavior. Use Route Handlers only where an HTTP endpoint is genuinely needed (e.g. an auth callback).
- Keep business logic small and explicit; centralize reusable validation, data access and permission checks when useful. Do not add an ORM, separate REST backend, global state framework, or complex architecture without a demonstrated need and approval.
- Use meaningful names, typed interfaces and schema validation. Avoid `any`, unsafe casts, broad lint disables and duplicated logic. Use generated Supabase database types once schema is available.
- Use async error handling, clear loading/empty/error states, and accessible controls. Never show a success message if persistence failed.
- No fake production data, simulated successful actions, placeholder credentials, or TODOs that conceal incomplete functionality. Development fixtures must be labeled and isolated from real user data.
- UI must follow `DESIGN_SYSTEM.md`: editorial minimalism, travel-oriented, no Notion-style sidebar, no folder tree, no admin dashboard.
- Use repository scripts consistently. Establish `lint`, `typecheck`, `format:check`, and `build` in P1.1; add test scripts when tests are introduced. Use the lint command appropriate to the installed ESLint/Next.js version. Keep scripts documented.

## 4. Security and data rules

- Never expose, request in chat, log, or commit database passwords, secret keys, service-role keys, access tokens, or real internal tour data. `.env.local` and other local secret files must be ignored by Git. Commit `.env.example` with names and empty values only.
- Use `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` for normal application clients. A publishable key is not an authorization mechanism. Do not add privileged keys to the runtime for ordinary CRUD.
- Treat every Server Action and Route Handler as externally callable. Verify the authenticated identity on the server, validate untrusted inputs with Zod, and enforce resource ownership. Do not trust a client-provided user ID.
- Enable and test Row Level Security (RLS) on every application table. Verify access to referenced resources as well as direct rows. Apply Storage policies to private buckets. No public reads of internal content.
- Store schema changes as reviewed, versioned SQL migrations in `supabase/migrations/`. Never silently alter a remote schema, reset a database, disable RLS, or delete production data. Explain manual migration steps if credentials or tooling are unavailable.
- Validate file size and allowed image types; use randomized, owner-scoped paths, private buckets, and authorized retrieval. Do not render arbitrary HTML or unsafe URL schemes from note content.
- Avoid sending internal notes or credentials to external APIs. Do not include real company materials in seed data or test fixtures.

## 5. Phase boundaries

- Phase 1: personal online guidebook, responsive UI, authentication, Tour/Stop/Note CRUD, rich-text editing, private images, initial deployment.
- Phase 2: structured note templates, bilingual UX, search, bookmarks, vocabulary, autosave and reading improvements.
- Phase 3: PWA installation, offline reading/search, cache lifecycle, performance, production hardening.

No AI, booking, payments, flashcards, native apps, collaboration, team administration, offline editing, or microservices in the current three-phase plan.
