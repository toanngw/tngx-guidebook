# guide.

Your personal field handbook.

## Local development

Use Node.js 24 LTS and npm. With nvm, run `nvm install` and `nvm use` from the repository root.

```sh
npm ci
npm run dev
```

Open <http://localhost:3000> to review the P1.2 UI. Explore links to three sample tours, their shared stops, and guide notes. The note editor holds edits on screen for the current visit, and the sign-in screen is read-only.

The itineraries, notes, and cover images are illustrative. Fixtures and covers live under `src/features/preview/` and are available through the app only in development. A production build serves the branded landing page.

## Environment

P1.2 runs and builds without a Supabase connection. When starting P1.3, copy `.env.example` to the Git-ignored `.env.local` and fill in your Supabase Project URL and Publishable Key there.

## Commands

| Command                | Purpose                                           |
| ---------------------- | ------------------------------------------------- |
| `npm run dev`          | Start the local development server                |
| `npm run lint`         | Run ESLint                                        |
| `npm run typecheck`    | Generate Next.js route types and check TypeScript |
| `npm run format:check` | Check formatting with Prettier                    |
| `npm run format`       | Apply Prettier formatting                         |
| `npm run build`        | Create the production build                       |
| `npm run start`        | Serve the production build locally                |

## Milestones

See [PHASE_1.md](PHASE_1.md) for progress and verification. Migrations and account provisioning are planned for P1.3, and deployment is planned for P1.6.
