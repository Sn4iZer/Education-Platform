# Education Platform

A platform for Moroccan students to learn Python, data and machine learning. See `docs/decisions.md` for the main technical decisions.

## Setup

You need Node.js 24, pnpm and Docker Desktop (running).

```sh
pnpm install
pnpm db:start
pnpm db:content
```

Copy `.env.example` to `.env.local`, then fill in the publishable and secret keys printed by `pnpm exec supabase status`.

```sh
pnpm dev
```

Open http://localhost:3000.

## Checks

```sh
pnpm lint
pnpm format:check
pnpm typecheck
pnpm test
pnpm test:rls
pnpm build
pnpm exec playwright install chromium
pnpm test:e2e
```

`pnpm test:rls` needs local Supabase running. `pnpm test:e2e` needs a fresh `pnpm build`.

## Database changes

1. `pnpm exec supabase migration new <name>` and write the SQL.
2. `pnpm db:reset`, then `pnpm db:content`, to rebuild the local database.
3. `pnpm db:types` to update the TypeScript types.
4. Add access tests in `tests/rls` and run `pnpm test:rls`.

## Exercises

Exercises are YAML files in `content/courses/<course>/exercises/`. `pnpm verify:exercises` runs every solution against its tests in real Python. Paid exercises live in a private repo, expected at `../Education-Platform-Content` (or `PRIVATE_CONTENT_DIR`); everything here works without it.

## Content

Course outlines and starting prices live in `content/`. After editing them, run `pnpm db:content` to import them into the local database. The import updates courses but never changes a product that already exists.

## Google login

The Google client ID and secret are set in the Supabase dashboard, not in this repo. Supabase must also allow these return addresses: `<site>/auth/callback**`. Google login is off in local development; the tests use local accounts instead.

## Deployment

Vercel builds a preview for each pull request and deploys `main` to production. Set these in the Vercel project:

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
- `NEXT_PUBLIC_SITE_URL`
- `SUPABASE_SECRET_KEY` (sensitive; the waitlist and contact forms need it)
- `NEXT_PUBLIC_POSTHOG_KEY` and `NEXT_PUBLIC_POSTHOG_HOST` (optional; analytics and the consent banner stay off without a key)
