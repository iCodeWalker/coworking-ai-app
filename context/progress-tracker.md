# Progress Tracker

Update this file whenever the current phase, active feature, or implementation state changes.

## Current Phase

- Floating workspace panels complete

## Current Goal

- The canvas fills the window below the navbar. Confirm the signed-in collaboration experience with two Clerk accounts.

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

- [10 Liveblocks setup](feature-specs/10-liveblocks-setup.md) - Typed cursor and thinking presence, user metadata, deterministic theme-based cursor colors and a cached Liveblocks Node client. POST /api/liveblocks-auth checks Clerk and project membership before creating or reusing a private room and issuing a token for that project.

- [11 Base canvas](feature-specs/11-base-canvas.md) - Replaced the placeholder with a Liveblocks-backed React Flow canvas. New rooms start empty. The canvas supports loose connections, fitView, a MiniMap, a dotted background, loading and connection error states. Shared canvasNode and canvasEdge types include node labels, colors and shapes.

- [12 Shape panel](feature-specs/12-shape-panel.md) - A floating bottom-center toolbar offers rectangle, diamond, circle, pill, cylinder and hexagon. Dragging carries the shape and dimensions. Dropping creates a shared canvasNode with an empty label, the neutral color and a shape-timestamp-counter ID. All six shapes use the same bordered rectangle with a centered label until shape-specific rendering is added.

- Floating workspace panels - Projects and AI Copilot float above the full-width canvas. The MiniMap and attribution move clear of open desktop panels while the graph and shape toolbar stay in place.

## In Progress

- None.

## Next Up

- Check sharing and shape creation between two signed-in Clerk accounts, including profile images and access after removal.

- Check workspace navigation, dialog focus, Enter submission and mobile dismissal in a signed-in browser.

- Confirm signed-in navigation from / to /editor, profile settings and logout with a Clerk account.

## Open Questions

- None.

## Architecture Decisions

- Dropped nodes use the pointer's flow coordinates as their center. React Flow fits existing graphs on entry and leaves the viewport unchanged when the first node is dropped into an empty room. The Liveblocks node change handler adds each new node to the shared graph.

- The server passes the authorized project ID to the client canvas. Each room has its own Liveblocks graph. The useLiveblocksFlow hook synchronizes node and edge changes. Controls, custom renderers, snapshot persistence and AI behavior remain outside Feature 11.

- The server uses LIVEBLOCKS_SECRET_KEY to grant access to one project room per session. The token includes the user's display name, avatar URL and cursor color.

- An invitation grants project access to the specified email. The owner can copy the workspace URL to send it. No outbound email service or local user table is specified.

- The workspace, project list and Liveblocks auth route share one server-side access filter. Owners qualify by Clerk user ID. Collaborator access requires a case-insensitive match to the verified primary Clerk email.

- The protected workspace uses /editor/[roomId] with the project ID as the room ID. The editor sends a suffix so the API can reproduce the room ID preview without accepting arbitrary primary keys.

- Use Prisma 7 with the existing PostgreSQL adapter. The collaborator's unique project/email pair avoids an extra ID. The optional canvas path stays empty until a snapshot exists.

- Keep generated shadcn components unchanged. Apply the dark palette and radius scale in app/globals.css.

## Session Notes

- Floating workspace panels passed the production build, TypeScript and lint. Edge checks with local sample data verified full canvas dimensions, unchanged pan and node positions across all desktop panel states, toolbar alignment, mobile sidebar switching and backdrop dismissal at 1280px, 1024px and 390px.

- Feature 12 passed the production build, TypeScript and lint. Helper checks covered malformed payloads and 30 unique IDs at one timestamp. Two Edge sessions with simulated Clerk users, PostgreSQL and the Liveblocks development service verified all six drag payloads, sizes, node data, drop positions after pan and zoom, label centering, synchronization and room re-entry. Checked toolbar spacing at 320px and 1280px. The temporary room was deleted and the database transaction rolled back.

- Feature 11 passed the production build, TypeScript and lint. Two Edge sessions used the workspace components, the auth handler, simulated Clerk identities, PostgreSQL and the Liveblocks development service. Verified empty rooms, loading, access errors, synchronized dragging, loose connections, deletion, room isolation and denied re-entry after collaborator removal. Desktop and mobile checks confirmed the MiniMap and sidebar content clear the Liveblocks badge. Temporary rooms were removed and the test transaction rolled back.

- Feature 10 passed the production build, TypeScript and lint. Signed-out HTTP requests returned 401. With simulated Clerk identities, PostgreSQL and the Liveblocks development service, owners and verified collaborators received tokens for the same private room. Nonmembers and removed collaborators received 403. Temporary rooms were deleted and database changes rolled back. Separate SDK checks verified session metadata, single-room permissions, stable colors, client reuse, invalid input and service errors.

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
