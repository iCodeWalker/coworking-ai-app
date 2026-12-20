# Progress Tracker

Update this file whenever the current phase, active feature, or implementation state changes.

## Current Phase

- Workspace styling

## Current Goal

- Workspace styling complete. Confirm the experience with signed-in owner and collaborator accounts.

## Completed

- [01 Design system](feature-specs/01-design-system.md) - Button, Card, Dialog, Input, Tabs, Textarea, ScrollArea, Lucide icons, shared cn() helper, and dark theme.

- [02 Editor](feature-specs/02-editor.md) - Navbar, floating project sidebar, and reusable dialog content.

- [03 Auth](feature-specs/03-auth.md) - Clerk provider, dark theme, responsive auth pages, default route protection, root redirect, protected editor and built-in user menu.

- [04 Project dialogs](feature-specs/04-project-dailogs.md) - Centered editor home, live slug preview, mock create, rename and delete, owner-only sidebar actions and mobile backdrop dismissal.

- [05 Prisma](feature-specs/05-prisma.md) - Project and collaborator models, cached client, automatic generation and initial migration. Production build and TypeScript passed.

- [06 Project APIs](feature-specs/06-project-apis.md) - Owner-scoped list, create, rename and delete endpoints. Requests without a room suffix use Prisma's default ID. Missing names default to Untitled Project.

- [07 Wire editor home](feature-specs/07-wire-editor-home.md) - Server-loaded owned and shared projects, room ID preview, real create/rename/delete actions, and protected workspace navigation. Deleting the active project returns to /editor.

- [08 Editor workspace shell](feature-specs/08-editor-workspace-shell.md) - Server-side room access, common denial screen, project navbar, active room highlighting, canvas placeholder and toggleable AI sidebar.

- [09 Share dialog](feature-specs/09-share-dailog.md) - Owners can invite and remove collaborators by email and copy the workspace link. Collaborators have a read-only list. Clerk provides names and avatars when available.

- Workspace styling - Compact project navbar, inset Projects and AI Copilot panels, and an expanding canvas placeholder with a subtle grid and theme-based lighting.

## In Progress

- None.

## Next Up

- Check sharing between two signed-in Clerk accounts, including live profile images and access after removal.

- Check workspace navigation, dialog focus, Enter submission and mobile dismissal in a signed-in browser.

- Confirm signed-in navigation from / to /editor, profile settings and logout with a Clerk account.

## Open Questions

- None.

## Architecture Decisions

- An invitation grants project access to the specified email. The owner can copy the workspace URL to send it. No outbound email service or local user table is specified.

- The workspace and project list share one server-side access filter. Owners qualify by Clerk user ID. Collaborator access requires a case-insensitive match to the verified primary Clerk email.

- The protected workspace uses /editor/[roomId] with the project ID as the room ID. The editor sends a suffix so the API can reproduce the room ID preview without accepting arbitrary primary keys.

- Use Prisma 7 with the existing PostgreSQL adapter. The collaborator's unique project/email pair avoids an extra ID. The optional canvas path stays empty until a snapshot exists.

- Keep generated shadcn components unchanged. Apply the dark palette and radius scale in app/globals.css.

## Session Notes

- Workspace styling passed the production build, TypeScript and lint. Reviewed desktop, collapsed-panel and mobile previews in Edge using sample project data and a stand-in account avatar. Mounted component checks covered sidebar toggles, mobile dismissal, project dialogs and sharing controls.

- Feature 09 passed production build, TypeScript, ESLint and signed-out HTTP checks. A rolled-back PostgreSQL test with simulated Clerk identities covered role restrictions, email normalization, duplicate invites and access revocation. Mounted dialog tests verified owner and read-only views, simulated profile data, invite, remove and the two-second Copied! state. A live Clerk query confirmed the unknown-email fallback.

- Feature 08 passed the production build, TypeScript, ESLint and signed-out HTTP redirects. Server-render tests with simulated Clerk identities and a rolled-back PostgreSQL transaction verified owner and collaborator views and identical denial screens for missing or inaccessible rooms. Isolated panel tests covered desktop toggles, narrow-screen overlays and resizing. Signed-in browser checks remain open.

- Feature 07 passed production build, TypeScript, ESLint and server-render checks. Tests used simulated Clerk identities and router calls with real PostgreSQL transactions. Verified owned and shared visibility, owner-only actions, room ID agreement, rename, and both delete paths. Rollback left no test projects. The workspace is an editor shell pending canvas integration.

- Feature 06 passed production build, TypeScript and targeted lint. All four methods returned 401 over HTTP when signed out. Isolated handler checks with simulated Clerk and Prisma covered owner filtering, default names, input validation, owner mutations, 403 and 404. Live authenticated database mutations remain untested.

- Applied 20261220000000_init. Prisma found no schema drift. Development cache and read-only queries on both tables passed with the direct PostgreSQL adapter. Accelerate was not live-tested.

- Updated both auth pages with a cyan-tinted 50/50 desktop layout and icon-led feature list. Small screens retain the form only. The app and Clerk now use the same generated Geist Sans family directly.

- Production build and lint passed. Signed-out HTTP checks on localhost returned 200 for both auth pages and nested steps. The root, editor, /sign-in-extra and /api/test redirected to /sign-in.
- Local Clerk URL settings were absent. The provider and proxy share /sign-in and /sign-up defaults. No environment files changed.

- Feature 04 used temporary in-memory projects. Feature 07 replaces them with persisted data and retains the shared New Project dialog.
