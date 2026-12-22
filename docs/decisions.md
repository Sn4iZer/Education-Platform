# Decision log

Decisions made while building. Where they differ from the private build brief, this file wins.

## Phase 0 (2026-12-22)

| Decision                                                                                                             | Why                                                                                                         |
| -------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| The GitHub repo is public, as a portfolio. Paid lessons, exercises, tests and solutions must never be committed here | Anyone could read them. **Before Phase 2**, set up a private content repo that the import script reads from |
| Working name is "Education Platform"                                                                                 | Final name is undecided; it lives in `lib/config.ts`                                                        |
| Supabase variables are `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` and `SUPABASE_SECRET_KEY`                              | Supabase plans to deprecate the `anon` and `service_role` keys named in the brief in early 2027             |
| Every URL has a language prefix (`/fr`, `/en`, `/ar`)                                                                | One predictable structure for links and search engines                                                      |
| `entitlements` is created in Phase 0, not 2b                                                                         | `has_access()` needs it, and it lets us test that paying students do get access                             |
| `modules` and `lessons` have slugs                                                                                   | Content files use text IDs and URLs need a lesson slug                                                      |
| `settings` has `is_public`                                                                                           | Separates public values (WhatsApp link) from private ones                                                   |
| No anonymous inserts into `leads` or `waitlist`                                                                      | Direct API calls would bypass rate limiting; Phase 1 forms go through the server                            |
| Client roles have no write grants except four profile columns                                                        | Least privilege; a policy mistake alone cannot open writes                                                  |
| Access helpers live in a `private` schema                                                                            | They run with elevated rights and should not be callable through the API                                    |
| Unpublishing a course hides its content from everyone except admins, including paying students                       | Simple rule for now. **Revisit in Phase 2b**, so that closing sales does not cut off current students       |
| `audit_log` is append-only, even for the server                                                                      | Makes the log trustworthy                                                                                   |

## Phase 1a (2026-12-22)

| Decision                                                                                    | Why                                                     |
| ------------------------------------------------------------------------------------------- | ------------------------------------------------------- |
| `products` and `prices` are created now, not in Phase 3                                     | The pricing page must read prices from the database     |
| The content import creates products but never updates them                                  | Prices edited in the database must not be overwritten   |
| Content is imported as SQL through the Supabase CLI                                         | No secret key is needed on the owner's machine          |
| Arabic covers the home, `/start` and not-found pages; other pages show French with a notice | Full Arabic is planned for Phase 5                      |
| Deep green with amber for errors; light and dark follow the system                          | Chosen by the owner; amber links to the intro film      |
| Exercises are listed but cannot be opened yet                                               | The in-browser editor is Phase 2a, and the pages say so |
| Unknown course URLs may return status 200 on first visit                                    | Next.js streams these pages; they carry `noindex`       |
| Google login comes first; email links wait for a domain                                     | Login emails need a verified sender domain              |

## Phase 1b (2026-12-22)

| Decision                                                                            | Why                                                                                                              |
| ----------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| Rate limits are counted in Postgres, 5 attempts per form every 10 minutes           | Free, and works across serverless instances. The limit is per connection, so people sharing one network share it |
| IP addresses are stored only as keyed hashes, deleted after about a day             | Limits abuse without keeping addresses                                                                           |
| Visit sources (UTM, referrer) stay in memory until consent, but are sent with forms | Shows which videos work without storing anything on the device; stated in the privacy policy                     |
| PostHog runs without cookies, autocapture, recordings or surveys                    | Only page views and named events are needed                                                                      |
| Joining the waitlist twice looks the same as joining once                           | Nobody can check whether an email is registered                                                                  |
| Forms use React and Zod, not react-hook-form                                        | They are short, and this avoids a dependency                                                                     |
| New leads are read in the Supabase dashboard for now                                | Admin pages come later, and email alerts need a domain                                                           |

## Phase 1c (2026-12-22)

| Decision                                                                           | Why                                                           |
| ---------------------------------------------------------------------------------- | ------------------------------------------------------------- |
| The session is checked only on account pages                                       | Public pages stay static, fast and cacheable                  |
| The header always says "log in"; signed-in visitors are sent on to their dashboard | Showing the login state would make every page dynamic         |
| Untranslated Arabic pages use the French page as canonical                         | Avoids duplicate French content under `/ar` in search results |
| Course structured data has no price or dates                                       | Enrolment is not open, so there is nothing true to state yet  |
| Accounts are deleted by hand on request                                            | A self-service button comes with account settings             |

## Phase 2a (2026-12-22)

| Decision                                                         | Why                                                                                 |
| ---------------------------------------------------------------- | ----------------------------------------------------------------------------------- |
| Python loads from the jsDelivr CDN at a pinned version           | Free, cached for a year, and saves Vercel bandwidth                                 |
| Python downloads on the first click, not on page load            | About 6 MB matters on mobile data                                                   |
| Exercises are YAML, not JSON                                     | Code and multi-line text are readable                                               |
| The website and `verify:exercises` share one Python test harness | An exercise that passes in CI behaves the same for learners                         |
| Exercises without input may have a single test                   | There is only one possible output; those that read input need three, one hidden     |
| Free exercises, with solutions, are in this public repo          | They are free anyway, and CI can verify them. The site itself never sends solutions |
| Drafts and solved exercises are kept in the browser              | Works without an account; saving to the account is the next step                    |
