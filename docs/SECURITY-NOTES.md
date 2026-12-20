# Security notes

Known issues to resolve before this demo becomes a real service. The CI "Dependency audit" job
prints the current `npm audit` report on every run and links here.

## Dependency advisories (18 Dec 2026)

`npm audit --omit=dev` reports 3 after moving to Next 14.2.35 and applying the non-breaking fixes:

| Package | Severity | Fix | Effort |
|---|---|---|---|
| `next` 14.2.35 | Critical | Next 16 (no further 14.x releases) | Large: async `params` / `searchParams` / `cookies()`, caching defaults, React 19 |
| `postcss` (bundled inside `next`) | High | Comes with the Next upgrade | None beyond Next |
| `zod` 3.25 | High | zod 4 | Medium: some schema APIs and error formats changed |

Several Next advisories apply only to features this app does not use (the Pages Router with i18n,
rewrites, Windows hosting, the image optimizer with remote patterns), but some apply to the App
Router and Server Actions it does use. Plan the Next 16 upgrade before any public deployment.

## Deferred application items

- Login has no rate limit.
- Registration reveals whether an email is already registered.
- Sign-out clears the cookie but does not cancel the token itself (a copied cookie stays valid
  until it expires). Disabling or re-roling a user, or deleting the account, does end their
  session at once: every request checks that the account is still ACTIVE with the same role.
- The Dockerfile runs `prisma db push --accept-data-loss` at start-up; use migrations
  (`prisma migrate deploy`) for a real database.
- `DEMO_MODE=true` shows one-click demo sign-ins and the demo password on `/login`; it must be
  `false` anywhere real accounts exist.
