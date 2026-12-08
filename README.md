# guide.

Your personal field handbook.

## Local development

Use Node.js 24 LTS and npm. With nvm, run `nvm install` and `nvm use` from the repository root.

Copy `.env.example` to the Git-ignored `.env.local` if needed. Put the Supabase Project URL and Publishable Key in the two named variables. Use the project origin with no path. Keep local credentials out of Git and use the publishable key for application clients.

```sh
npm ci
npm run dev
```

Open <http://localhost:3000>. Normal development and production both require a Supabase session to open the handbook. The Login screen shows a configuration message when the public settings are missing or invalid. The authenticated home and Account screen are available in P1.3. Tour, stop, and note management come in later milestones.

To reopen the approved illustrative UI without signing in, start a separate development server with `GUIDEBOOK_PREVIEW=1 npm run dev`. The sign-in screen in that mode is read-only, and the preview editor keeps changes only while that screen is open. Production builds ignore the preview switch.

## Supabase setup

The foundation migration is applied to `guidebook` (`nkembzvhhigkvfogfrrj`). The Supabase CLI labels this target `production`. Local and remote migration history both show `20261208000000`. The five application tables, ownership policies, profile trigger and private `handbook-images` bucket were verified in the hosted catalog. P1.3 hosted integration testing passed.

1. In **Authentication → Sign In / Providers**, enable Email and **Confirm email**, and disable public signup and anonymous sign-ins. These settings were verified on the linked project. [Supabase Auth configuration](https://supabase.com/docs/guides/auth/general-configuration)
2. For a fresh project, verify the linked project reference and run `supabase db push --remote --dry-run`. After approval, apply the reviewed [foundation migration](supabase/migrations/20261208000000_handbook_foundation.sql) with `supabase db push --remote` and verify the version with `supabase migration list --remote`. [Supabase database migrations](https://supabase.com/docs/guides/deployment/database-migrations)
3. In **Authentication → Users**, manually create the owner account with an email and a strong password. Confirm the email according to the project's Auth settings before testing. The migration backfills profiles for existing Auth accounts, and an insert trigger creates profiles for new accounts. No public signup, recovery screen, or email callback is required by these password-only app flows.
4. Restart the app. Check invalid and valid sign-in, profile creation, Account, session persistence after reload, token refresh, sign-out, and the redirect from a protected URL after sign-out.
5. With separate approval, use two test accounts and synthetic records and images on a disposable hosted Supabase project. Use the publishable key and each user's session to verify own-record access, anonymous denial, cross-owner read/write/delete denial, rejected cross-owner itinerary and note references, and private image isolation through the Data and Storage APIs. Remove the synthetic objects and rows after testing.

The database restricts referenced stops and notes to the same owner. Deleting a tour removes its itinerary links, and deleting a still-attached stop is blocked. Deleting an unassigned stop cascades to its notes. Account deletion requires first removing the account's relational content and deleting its stored files through the Storage API. There is no account-deletion UI. Uploading and content validation will be added with the relevant management flows.

For local SQL regression checks, use a disposable Supabase instance with the migration applied, the standard loopback PostgreSQL port 54322, and a local `psql` client. Run `npm run test:rls`. Its synthetic rows and temporary test policy are inside a rolled-back transaction. The app itself does not require Docker or a local database.

Final local verification passed lint, TypeScript, formatting, and the production build on Node.js 24.23.0 LTS. Prettier checks `supabase/config.jsonc` and skips the generated `supabase/.temp/` and `supabase/.branches/` directories, which Git also ignores.

Both test accounts passed hosted SDK authentication and browser sign-in, session persistence, and sign-out checks. Hosted Data and Storage API checks passed in both ownership directions. Cleanup was verified with zero business rows and zero Storage objects, and both test accounts and profiles were preserved. The owner approved this run as a one-time exception for the empty development project `nkembzvhhigkvfogfrrj`. Future fixture tests still require an authorized disposable hosted target.

The performance advisor flagged the composite `tour_stops_tour_id_owner_id_fkey` on `public.tour_stops (tour_id, owner_id)` as lacking a covering index. It also reported six indexes without recorded use on the empty hosted schema. See [the P1.3 log](PHASE_1.md#2026-12-08--p13-post-migration-verification) for the index names.

## Commands

| Command                | Purpose                                                                      |
| ---------------------- | ---------------------------------------------------------------------------- |
| `npm run dev`          | Start the local development server                                           |
| `npm run lint`         | Run ESLint                                                                   |
| `npm run typecheck`    | Generate Next.js route types and check TypeScript                            |
| `npm run format:check` | Check formatting with Prettier                                               |
| `npm run format`       | Apply Prettier formatting                                                    |
| `npm run build`        | Create the production build                                                  |
| `npm run start`        | Serve the production build locally                                           |
| `npm run test:rls`     | Run SQL ownership and integrity assertions against disposable local Supabase |

See [PHASE_1.md](PHASE_1.md) for progress and verification. Deployment is planned for P1.6.
