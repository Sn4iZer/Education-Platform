# Education Platform

A platform for Moroccan students to learn Python, data and machine learning. See `BUILD_BRIEF.md` for the full plan and `docs/decisions.md` for decisions made along the way.

## Setup

You need Node.js 24, pnpm and Docker Desktop (running).

```sh
pnpm install
pnpm db:start
```

Copy `.env.example` to `.env.local`, then fill in the publishable key printed by `pnpm exec supabase status`.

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
2. `pnpm db:reset` to rebuild the local database.
3. `pnpm db:types` to update the TypeScript types.
4. Add access tests in `tests/rls` and run `pnpm test:rls`.

## Deployment

Vercel builds a preview for each pull request and deploys `main` to production. Set these in the Vercel project:

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
- `NEXT_PUBLIC_SITE_URL`
