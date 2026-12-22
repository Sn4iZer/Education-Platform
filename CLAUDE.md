@AGENTS.md

# Education Platform

Darija-first platform for Moroccan students learning Python, data and ML. `BUILD_BRIEF.md` is the source of truth. It is private: it exists only on the owner's machine and must never be committed. `docs/decisions.md` records where we differ from it.

**Status:** Phase 2a, first part (exercise engine, 10 free exercises). Next: save progress for signed-in students, then 20 paid exercises in the private repo, then Phase 2b. Build one phase at a time and stop after each with a demo checklist.

## Stack

Next.js 16 (App Router, Cache Components), React 19, strict TypeScript, Tailwind 4, next-intl, Supabase (Postgres, Auth, RLS), Zod, Vitest, Playwright, pnpm, Node 24. Hosted on Vercel and Supabase.

## Commands

| Command                                        | Purpose                                                      |
| ---------------------------------------------- | ------------------------------------------------------------ |
| `pnpm dev`                                     | Run the app                                                  |
| `pnpm lint` / `pnpm format` / `pnpm typecheck` | Static checks                                                |
| `pnpm test`                                    | Unit tests                                                   |
| `pnpm build`, then `pnpm test:e2e`             | Browser tests against the production build                   |
| `pnpm db:start` / `pnpm db:stop`               | Local Supabase (needs Docker)                                |
| `pnpm db:reset`                                | Rebuild the local database from migrations and seed          |
| `pnpm test:rls`                                | Access tests against local Supabase                          |
| `pnpm db:types`                                | Regenerate `lib/supabase/database.types.ts` after migrations |

## Conventions

- All UI text lives in `messages/{fr,en,ar}.json`. French and English have identical keys. Arabic may omit whole sections, which then show in French.
- Client Components only receive the message sections listed in `app/[locale]/layout.tsx`.
- Public data is read through cached functions in `lib/catalog.ts` (refreshed about every hour). Prices and the WhatsApp number live in the database, never in code.
- Style links as buttons with `buttonClass()`, not `buttonVariants()`, so conflicting classes are merged.
- `proxy.ts` checks the session only on `/dashboard` and `/login`, so public pages stay static. Pages and actions must still verify the user with `supabase.auth.getClaims()`, never `getSession()`.
- Indexable pages use `pageMetadata()` from `lib/seo.ts` and are listed in `app/sitemap.ts`. When a page gets Arabic text, add it to `arabicPaths`.
- Public forms go through `handleForm()` in `app/actions/forms.ts`: hidden bot field, Zod validation, rate limit, then save. Error text is translated in the browser.
- Analytics load only after consent, through `track()` in `lib/analytics.ts`. Never pass personal data to it, and never store anything on the device before consent. Update the privacy and cookie pages when this changes.
- Colours follow the system light or dark setting. Amber (`signal`) is reserved for errors and notices.
- Pages live in `app/[locale]`. Use `Link` and navigation helpers from `@/i18n/navigation`.
- Use logical Tailwind classes (`ms-`, `pe-`, `text-start`) so RTL works. Design at 360 px first.
- The brand name comes from `lib/config.ts`.
- Conventional commits, one per working step.

## Exercises

- One YAML file per exercise in `content/courses/<course>/exercises/`, checked by `lib/content-schema.ts`. `function` exercises use assertions, `script` exercises compare printed output.
- After changing one, run `pnpm verify:exercises`: it runs every solution and starter code in real Python.
- Python runs in the browser: `components/exercise-workspace.tsx` → `lib/python/runner.ts` → `public/python-worker.mjs`, which runs the code in `lib/python/harness.ts`. The worker is a plain file because Turbopack turns bundled workers into classic ones, which Pyodide rejects.
- `PYODIDE_VERSION` and the `pyodide` dev dependency must stay equal.
- Python downloads only when the learner presses a button (about 6 MB).

## Database and security

- Change the schema only through new files in `supabase/migrations`. Never edit an applied migration.
- Nothing is reachable by default: every table needs RLS, explicit grants and tests in `tests/rls`.
- Client roles only read (plus their own profile fields). Other writes go through server code using `createAdminClient()`, after checking the caller.
- RLS helpers live in the `private` schema, which is not exposed by the API.
- This repo is public. Never commit paid lessons, exercises, tests or solutions; they belong in the private repo `Education-Platform-Content`, cloned next to this one. The content import reads both and refuses paid exercises found here.
- After `pnpm db:reset`, run `pnpm db:content` to import `content/` (course outlines, starting prices).
- Never send solutions to the client. Never expose or commit `SUPABASE_SECRET_KEY`.
- Ask the owner before changing the hosted Supabase project.

## Working rules

- Plan first, keep tasks narrow, and ask before adding dependencies.
- Stop and list options after 2-3 failed fixes.
- The finished platform must not call paid AI APIs at runtime.
