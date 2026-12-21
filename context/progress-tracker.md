# Progress Tracker

Update this file whenever the current phase, active feature, or implementation state changes.

## Current Phase

- [21 Canvas autosave](feature-specs/21-canvas-autosave.md) complete

## Current Goal

- Persist canvas snapshots in Vercel Blob, restore only empty rooms and show save status in the workspace.

## Completed

- Added Trigger.dev SDK, worker configuration, development and deployment scripts, and a health-check task.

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

- [12 Shape panel](feature-specs/12-shape-panel.md) - A floating bottom-center toolbar offers rectangle, diamond, circle, pill, cylinder and hexagon. Dragging carries the shape and dimensions. Dropping creates a shared canvasNode with an empty label, the neutral color and a shape-timestamp-counter ID.

- Floating workspace panels - Projects and AI Copilot float above the full-width canvas. The MiniMap and attribution move clear of open desktop panels while the graph and shape toolbar stay in place.

- [13 Node shapes](feature-specs/13-node-shape.md) - Rectangles, pills and circles use CSS. Diamonds, hexagons and cylinders use scalable SVGs. Selected outlines brighten. A local preview follows the cursor at canvas zoom, matches the dropped shape and clears on drop or cancellation. Node creation is unchanged.

- Canvas connections - Hovering, selecting or dragging a node reveals four boundary dots, or six on a hexagon. Dragging between dots on different nodes previews and creates a smooth Bézier curve. Existing lines use the same routing. Both endpoints stay attached as nodes move.

- [14 Node editing](feature-specs/14-node-editing.md) - Selected nodes show square resize handles (96 × 56 minimum) and double-clicking the centered label area opens an inline textarea over the label with live React Flow/Liveblocks sync, blur/Escape dismissal and canvas interaction isolation.

- [15 Node color toolbar](feature-specs/15-node-color-toolbar.md) - Defined the 8 predefined background/text color pairs in `types/canvas.ts` (reusing `--node-neutral` and `--node-neutral-foreground`), added a floating `NodeToolbar` above selected nodes with active-ring selection and tight text-color hover glow, isolated toolbar pointer interactions, and wired node fill and label/placeholder colors through `updateNodeData`.

- [16 Edge behavior](feature-specs/16-edge-behavior.md) - Added `CanvasEdgeView` with `getSmoothStepPath` right-angle routing, `BaseEdge` 24px interaction hit width, `EdgeLabelRenderer` midpoint pill-badge labels, faint active-edge hints, auto-growing inline label input saving on blur/Enter/Escape via `updateEdgeData`, rounded light stroke + `MarkerType.ArrowClosed` defaults, `ConnectionLineType.SmoothStep`, and handle fade-in transitions.

- [17 Canvas ergonomics](feature-specs/17-canvas-ergonomics.md) - Added `CanvasControls` as a pill-shaped bottom-left toolbar above the shape panel with animated React Flow zoom/fit-view buttons, divider, and disabled-aware Liveblocks undo/redo buttons; added `hooks/useKeyboardShortcuts.ts` for `+`/`=`, `-`, `Cmd/Ctrl + Z`, `Cmd/Ctrl + Shift + Z`, and `Cmd/Ctrl + Y` (skipping editable fields); and removed `<MiniMap />`.

- [18 Starter template](feature-specs/18-starter-template.md) - Created `components/editor/starter-templates.ts` (`CanvasTemplate`, `CANVAS_TEMPLATES` with 4 templates using shared canvas types and color palette), `components/editor/starter-templates-modal.tsx` with scrollable template cards and lightweight fixed-viewport SVG previews, and wired the navbar Templates button through `CanvasTemplateProvider` into `WorkspaceCanvas` to atomically clear and replace existing Liveblocks nodes/edges via `room.batch` and fit the view once measured.

- [19 Presence avatars](feature-specs/19-presence-avatars.md) - The canvas shows up to five collaborator photos or initials and an overflow count. The panel hides when alone. The account button stays in the navbar. Liveblocks shares cursor positions in flow coordinates and clears them on mouse leave. Both displays exclude the current Clerk ID.

- [20 AI sidebar shell](feature-specs/20-ai-sidebar-shell.md) - The floating AI Workspace includes AI Architect starter prompts, a growing composer, local preview messages and a Specs tab with a demo card. Generation and download are disabled.

- [21 Canvas autosave](feature-specs/21-canvas-autosave.md) - Authorized canvas GET and PUT routes store validated JSON in private Vercel Blob and reuse Prisma's canvasJsonPath. The workspace debounces writes for 1.2 seconds, shows save status and retry, and checks Liveblocks again before restoring an empty room.

## In Progress

- None.

## Next Up

- Configure TRIGGER_PROJECT_REF and verify health-check in the Trigger.dev development dashboard.

- Verify a signed-in save and restore with the configured private Blob store and concurrent collaborators.

- Verify avatar updates and cursor movement across two signed-in sessions with different canvas zoom levels.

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

- Workspace fixes passed production build and lint. Simulated checks covered deletion, editable targets and save feedback. React Flow utility checks covered 18 shape/zoom combinations and 16 cardinal handle pairs. Signed-in browser and multi-client verification remain open.

- Workspace canvas routes Delete and Backspace through Liveblocks including incident edges, prioritizes connection dots above resize lines, and cancels pending automatic fits on centered drops.

- Workspace navbar shows temporary save feedback and keeps the account menu on editor home. Clerk avatar images are allowed over HTTPS. The canvas route already uses private Blob SDK reads and writes.

- Feature 21 passed production build, TypeScript and lint. Simulated API and hook tests covered access denial, invalid input, all four starter templates, snapshot round trips, skipped loads, edits during loading, clearing the graph and retrying failed reads. No live Blob writes were made.

- Feature 20 passed production build, TypeScript and lint. Simulated handlers covered starter selection, blank input, Enter submission, Shift+Enter and draft clearing. Browser layout and interaction checks remain open.

- Feature 19 passed production build, TypeScript and lint. Simulated rendering covered empty rooms, duplicate self connections, conditional divider, photos, initials, overflow and cursor placement after pan and zoom.

- Feature 18 passed `npx tsc --noEmit`, `npm run lint` and `npm run build` after all edits. Created `components/editor/starter-templates.ts`, `components/editor/starter-templates-modal.tsx`, and `components/editor/canvas-template-context.tsx`, and wired the navbar button and batched collaborative replacement + measured `fitView` into `EditorNavbar`, `EditorShell`, and `WorkspaceCanvas`.

- Feature 17 passed `npx tsc --noEmit`, `npm run lint` and `npm run build` after all edits. Created `hooks/useKeyboardShortcuts.ts` and `components/editor/canvas-controls.tsx`, wired Liveblocks `useUndo`/`useRedo`/`useCanUndo`/`useCanRedo` and removed `<MiniMap />` in `components/editor/workspace-canvas.tsx`, updated `.controlBar` layout and removed minimap rules in `components/editor/editor.module.css`, and synced `ui-context.md`.

- Feature 16 passed `npx tsc --noEmit`, `npm run lint` and `npm run build` after all edits. Implemented `CanvasEdgeData` in `types/canvas.ts`, `CanvasEdgeView` in `components/editor/canvas-edge.tsx`, edge defaults and `SmoothStep` connection line in `components/editor/workspace-canvas.tsx`, edge dimming/brightening, handle fade-in and label grid CSS in `components/editor/editor.module.css`, and synced `architecture-context.md` and `ui-context.md`.

- Feature 15 passed `npx tsc --noEmit`, `npm run lint` and `npm run build` after all edits. Implemented `NODE_COLOR_PALETTE` and `getNodeColorPair` in `types/canvas.ts`, `NodeColorToolbar` using React Flow's `NodeToolbar`, swatch styling/glow in `components/editor/editor.module.css`, and dynamic fill/text color rendering in `components/editor/canvas-node.tsx` and `components/editor/node-label.tsx`.

- Feature 14 passed `npx tsc --noEmit`, `npm run lint` and `npm run build` after final edits. Updated the empty-label `span` and `::placeholder` to 60% of `--node-neutral-foreground` (raising placeholder contrast on `--node-neutral` above 4.5:1) and added `leading-tight` on the label wrapper for vertical clearance in the smallest 96 × 56 diamond label area; verified the compiled rules in `.next/static/chunks/`.

- Automatic connections passed the production build, TypeScript and lint. Two Edge sessions with simulated Clerk identities and Liveblocks verified that direct and looping drags produce a single Bézier curve in preview and on drop. New edges store no pointer samples. An edge with older bend data stayed smooth after moving a node and reopening the room. Also checked dot placement, selection, zoom, cancelled and same-node drops, synchronization and deletion. The temporary room was removed and database changes rolled back.

- Feature 13 passed the production build, TypeScript and lint. Two Edge sessions with simulated Clerk identities, PostgreSQL and the Liveblocks development service verified all six shapes, selected borders, centered labels, SVG scaling and room re-entry. Only the dragging session saw the ghost. Its bounds matched the node after pan and zoom, and cancellation left the graph unchanged. Increased mobile toolbar clearance to avoid the Liveblocks badge at 320px. Temporary rooms were deleted and test transactions rolled back.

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
