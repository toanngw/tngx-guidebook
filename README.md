# guide.

Your personal field handbook.

## Local development

Use Node.js 24 LTS and npm. With nvm, run `nvm install` and `nvm use` from the repository root.

```sh
npm ci
npm run dev
```

Open <http://localhost:3000> to view the starter page.

## Environment

The P1.1 starter runs and builds without a Supabase connection. When starting P1.3, copy `.env.example` to the Git-ignored `.env.local` and fill in your Supabase Project URL and Publishable Key there.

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

See [PHASE_1.md](PHASE_1.md) for progress and selected tool versions. The starter contains one static page. Migrations and account provisioning are planned for P1.3, and deployment is planned for P1.6.
