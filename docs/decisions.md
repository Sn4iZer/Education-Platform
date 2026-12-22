# Decision log

Decisions made while building. Where they differ from `BUILD_BRIEF.md`, this file wins.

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
