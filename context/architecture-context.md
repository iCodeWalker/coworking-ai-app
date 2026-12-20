# Architecture Context

## Stack

| Layer            | Technology              | Role                                                           |
| ---------------- | ----------------------- | -------------------------------------------------------------- |
| Framework        | Next.js 16 + TypeScript | Full-stack app with server/client boundaries                   |
| UI               | Tailwind + shadcn/ui    | Component composition and styling                              |
| Auth             | Clerk                   | User identity and route protection                             |
| Database         | Prisma + PostgreSQL     | Relational metadata: projects, collaborators, specs, task runs |
| Canvas           | Liveblocks + React Flow | Real-time collaborative canvas, presence, and cursors          |
| Background tasks | Trigger.dev             | Durable AI generation workflows                                |
| Artifact storage | Vercel Blob             | Canvas snapshots and generated Markdown specs                  |

## System Boundaries

- `app/api` — Authenticated request handlers: input validation, ownership checks, task triggering, and persistence.
- `trigger` — Long-running background jobs: AI design generation and spec generation.
- `lib` — Shared infrastructure: Prisma client, access control helpers, and utilities.
- `components` — UI composition: canvas surfaces, sidebars, dialogs, and interactive elements.
- `prisma` — Database schema and generated client output.
- `data` — Legacy local directory. Not used for new artifacts.

## Storage Model

- **Database**: metadata, ownership, relationships, and task run records.
- **Vercel Blob**: generated artifacts — canvas snapshots at `canvas/{projectId}.json` and specs at `specs/{projectId}/{specId}.md`.
- Project records, spec records, and task run records belong in PostgreSQL.
- Canvas content and Markdown output are stored in and retrieved from Vercel Blob. The project canvas API checks membership for reads and writes, uses a private Blob store and bypasses cached reads. Existing Liveblocks graphs take precedence over snapshots.
- The blob URL is stored in the database (`canvasJsonPath`, `filePath`) as the reference to the artifact.

## Auth and Collaboration Model

- Every project has a single owner (Clerk user ID).
- Projects can include additional collaborators.
- Members can view the collaborator list. Only the owner can add or remove email addresses. The project link identifies a workspace and never grants access on its own.
- New collaborator emails are trimmed and stored in lowercase. Clerk Backend API lookups supply names and avatars at read time. No local user profiles are stored.
- Only authenticated users can access protected routes.
- Only the owner or a collaborator can mutate project resources.
- GET /api/projects lists owned projects. The editor also loads shared projects on the server by matching collaborator emails to the verified primary Clerk email, ignoring case. Only the owner can rename or delete the project itself.
- The server checks /editor/[roomId] against the same owner or collaborator criteria before rendering the workspace. Missing and inaccessible rooms show the same denial screen. The project ID is also the Liveblocks room ID. For editor creation the server derives the ID from the name and a short random suffix supplied by the editor. Renaming preserves the ID. Requests without a suffix retain Prisma's default ID.
- POST /api/liveblocks-auth verifies Clerk identity and project membership before contacting Liveblocks. New rooms are private and each session grants write access only to the requested project.
- The server renders the workspace shell after checking access. The client canvas joins the project room and uses useLiveblocksFlow to synchronize nodes and edges in Liveblocks Storage. New graphs start empty. Artifact snapshots are separate from the live graph.
- A canvasEdge links named handles on two different nodes with right-angle smooth-step routing, rounded light strokes, arrowheads, and optional inline labels stored in `edge.data.label` and synced via `updateEdgeData`. The preview stays local. New edges omit pointer samples and the renderer ignores any bends saved on older edges.

## Starter System Designs

- Prebuilt templates are static canvas snapshots stored in the codebase.
- Templates are loaded into the active Liveblocks room when a user imports one.
- Import can occur on canvas creation or from within the editor at any time.
- Template data follows the same node/edge schema as user-created canvas content.
- Templates do not require a separate database record; they are resolved by template ID at import time.

## AI Generation Model

### Design Generation

- Input: user prompt, project context, and current canvas state.
- Execution: durable background task via Trigger.dev.
- Output: structured node and edge updates written into the shared Liveblocks room.

### Spec Generation

- Input: current canvas graph and project context.
- Execution: durable background task via Trigger.dev.
- Output: Markdown technical spec saved to the filesystem and linked to the project in the database.

## Invariants

1. Request handlers do not run long-lived AI work — that belongs in background tasks.
2. Metadata and large generated artifacts are stored in separate layers.
3. Auth and ownership are enforced at every mutation boundary.
4. Client components are used only where browser interactivity or real-time state requires them.
5. The canvas schema must remain consistent between user-created content and imported templates.
