# Progress Tracker

Update this file whenever the current phase, active feature, or implementation state changes.

## Current Phase

- Editor home integration

## Current Goal

- Editor home integration complete. Confirm the flows in a signed-in browser.

## Completed

- [01 Design system](feature-specs/01-design-system.md) - Button, Card, Dialog, Input, Tabs, Textarea, ScrollArea, Lucide icons, shared cn() helper, and dark theme.

- [02 Editor](feature-specs/02-editor.md) - Navbar, floating project sidebar, and reusable dialog content.

- [03 Auth](feature-specs/03-auth.md) - Clerk provider, dark theme, responsive auth pages, default route protection, root redirect, protected editor and built-in user menu.

- [04 Project dialogs](feature-specs/04-project-dailogs.md) - Centered editor home, live slug preview, mock create, rename and delete, owner-only sidebar actions and mobile backdrop dismissal.

- [05 Prisma](feature-specs/05-prisma.md) - Project and collaborator models, cached client, automatic generation and initial migration. Production build and TypeScript passed.

- [06 Project APIs](feature-specs/06-project-apis.md) - Owner-scoped list, create, rename and delete endpoints. Requests without a room suffix use Prisma's default ID. Missing names default to Untitled Project.

- [07 Wire editor home](feature-specs/07-wire-editor-home.md) - Server-loaded owned and shared projects, room ID preview, real create/rename/delete actions, and protected workspace navigation. Deleting the active project returns to /editor.

## In Progress

- None.

## Next Up

- Check workspace navigation, dialog focus, Enter submission and mobile dismissal in a signed-in browser.

- Confirm signed-in navigation from / to /editor, profile settings and logout with a Clerk account.

## Open Questions

- None.

## Architecture Decisions

- Extract the inline project query for server use and use /editor/[projectId] for the protected workspace shell. The editor sends a suffix so the API can reproduce the room ID preview without accepting arbitrary primary keys.

- Use Prisma 7 with the existing PostgreSQL adapter. The collaborator's unique project/email pair avoids an extra ID. The optional canvas path stays empty until a snapshot exists.

- Keep generated shadcn components unchanged. Apply the dark palette and radius scale in app/globals.css.

## Session Notes

- Feature 07 passed production build, TypeScript, ESLint and server-render checks. Tests used simulated Clerk identities and router calls with real PostgreSQL transactions. Verified owned and shared visibility, owner-only actions, room ID agreement, rename, and both delete paths. Rollback left no test projects. The workspace is an editor shell pending canvas integration.

- Feature 06 passed production build, TypeScript and targeted lint. All four methods returned 401 over HTTP when signed out. Isolated handler checks with simulated Clerk and Prisma covered owner filtering, default names, input validation, owner mutations, 403 and 404. Live authenticated database mutations remain untested.

- Applied 20261220000000_init. Prisma found no schema drift. Development cache and read-only queries on both tables passed with the direct PostgreSQL adapter. Accelerate was not live-tested.

- Updated both auth pages with a cyan-tinted 50/50 desktop layout and icon-led feature list. Small screens retain the form only. The app and Clerk now use the same generated Geist Sans family directly.

- Production build and lint passed. Signed-out HTTP checks on localhost returned 200 for both auth pages and nested steps. The root, editor, /sign-in-extra and /api/test redirected to /sign-in.
- Local Clerk URL settings were absent. The provider and proxy share /sign-in and /sign-up defaults. No environment files changed.

- Feature 04 used temporary in-memory projects. Feature 07 replaces them with persisted data and retains the shared New Project dialog.
