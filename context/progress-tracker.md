# Progress Tracker

Update this file whenever the current phase, active feature, or implementation state changes.

## Current Phase

- Prisma project storage

## Current Goal

- Prisma foundation complete. The editor still uses mock projects.

## Completed

- [01 Design system](feature-specs/01-design-system.md) - Button, Card, Dialog, Input, Tabs, Textarea, ScrollArea, Lucide icons, shared cn() helper, and dark theme.

- [02 Editor](feature-specs/02-editor.md) - Navbar, floating project sidebar, and reusable dialog content.

- [03 Auth](feature-specs/03-auth.md) - Clerk provider, dark theme, responsive auth pages, default route protection, root redirect, protected editor and built-in user menu.

- [04 Project dialogs](feature-specs/04-project-dailogs.md) - Centered editor home, live slug preview, mock create, rename and delete, owner-only sidebar actions and mobile backdrop dismissal.

- [05 Prisma](feature-specs/05-prisma.md) - Project and collaborator models, cached client, automatic generation and initial migration. Production build and TypeScript passed.

## In Progress

- None.

## Next Up

- Check dialog focus, Enter submission and mobile dismissal in a signed-in browser.

- Confirm signed-in navigation from / to /editor, profile settings and logout with a Clerk account.

## Open Questions

- None.

## Architecture Decisions

- Use Prisma 7 with the existing PostgreSQL adapter. The collaborator's unique project/email pair avoids an extra ID. The optional canvas path stays empty until a snapshot exists.

- Keep generated shadcn components unchanged. Apply the dark palette and radius scale in app/globals.css.

## Session Notes

- Applied 20261220000000_init. Prisma found no schema drift. Development cache and read-only queries on both tables passed with the direct PostgreSQL adapter. Accelerate was not live-tested.

- Updated both auth pages with a cyan-tinted 50/50 desktop layout and icon-led feature list. Small screens retain the form only. The app and Clerk now use the same generated Geist Sans family directly.

- Production build and lint passed. Signed-out HTTP checks on localhost returned 200 for both auth pages and nested steps. The root, editor, /sign-in-extra and /api/test redirected to /sign-in.
- Local Clerk URL settings were absent. The provider and proxy share /sign-in and /sign-up defaults. No environment files changed.

- TypeScript, ESLint and isolated hook checks passed for slug updates, blank input, create, rename, cancel, delete and shared-project restrictions. Both New Project buttons use the same dialog. Changes reset on refresh.
