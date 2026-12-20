# UI Context

## Theme

Dark only. No light mode. The visual language is a dark technical workspace — near-black backgrounds, layered surfaces, and vivid accent colors for interactive elements.

All colors are defined as CSS custom properties in `globals.css` and mapped to Tailwind tokens via `@theme inline`. Components must use these tokens — no hardcoded hex values or raw Tailwind color classes like `zinc-*`.

| Role             | CSS Variable           | Hex / Value               |
| ---------------- | ---------------------- | ------------------------- |
| Page background  | `--bg-base`            | `#080809`                 |
| Surface          | `--bg-surface`         | `#111114`                 |
| Elevated surface | `--bg-elevated`        | `#18181c`                 |
| Subtle surface   | `--bg-subtle`          | `#1e1e23`                 |
| Default border   | `--border-default`     | `#2a2a30`                 |
| Subtle border    | `--border-subtle`      | `#3a3a42`                 |
| Primary text     | `--text-primary`       | `#f0f0f4`                 |
| Secondary text   | `--text-secondary`     | `#c0c0cc`                 |
| Muted text       | `--text-muted`         | `#808090`                 |
| Faint text       | `--text-faint`         | `#505060`                 |
| Brand accent     | `--accent-primary`     | `#00c8d4` (cyan)          |
| Brand dim        | `--accent-primary-dim` | `rgba(0, 200, 212, 0.12)` |
| AI accent        | `--accent-ai`          | `#6457f9` (indigo-purple) |
| AI text          | `--accent-ai-text`     | `#8b82ff`                 |
| Error            | `--state-error`        | `#ff4d4f`                 |
| Success          | `--state-success`      | `#34d399`                 |
| Warning          | `--state-warning`      | `#fbbf24`                 |

Tailwind utility names map to these variables. Use `bg-base`, `bg-surface`, `text-copy-primary`, `text-copy-muted`, `border-surface-border`, `text-brand`, `bg-accent-dim`, etc.

## Typography

| Role      | Font       | CSS Variable        |
| --------- | ---------- | ------------------- |
| UI text   | Geist Sans | `--font-geist-sans` |
| Code/mono | Geist Mono | `--font-geist-mono` |

Both fonts are loaded via `next/font/google` and applied as CSS variables on the `<html>` element. The base `body` uses Geist Sans with `antialiased`.

## Border Radius

Radius increases with surface depth — smaller for inner elements, larger for outer containers.

| Context           | Class         |
| ----------------- | ------------- |
| Inline / small UI | `rounded-xl`  |
| Cards / panels    | `rounded-2xl` |
| Modal / overlay   | `rounded-3xl` |

## Canvas

The top-right canvas panel shows up to five overlapping collaborator avatars and an overflow count. It hides when alone. The panel shifts left of the open desktop AI sidebar. Colored pointers and matching name badges follow collaborators in canvas coordinates.

### Node Color Palette

8 defined color pairs. Each pair specifies a dark node fill and a vivid contrasting text color tuned for readability on the dark canvas. `NODE_COLORS` in `types/canvas.ts` defines the color names used in shared node data.

| Node fill | Text color | Character              |
| --------- | ---------- | ---------------------- |
| `#1F1F1F` | `#EDEDED`  | Neutral dark (default) |
| `#10233D` | `#52A8FF`  | Blue                   |
| `#2E1938` | `#BF7AF0`  | Purple                 |
| `#331B00` | `#FF990A`  | Orange                 |
| `#3C1618` | `#FF6166`  | Red                    |
| `#3A1726` | `#F75F8F`  | Pink                   |
| `#0F2E18` | `#62C073`  | Green                  |
| `#062822` | `#0AC7B4`  | Teal                   |

Default node color: `#1F1F1F` with `#EDEDED` text.

### Edge Style

Drag from a boundary dot to a dot on another node. The preview and finished edge use clean right-angle smooth-step routing with rounded ends and an arrowhead at the target. Edges stay slightly dimmed at rest, brighten on hover or selection, and use a wider invisible hit path. Double-clicking an edge edits its midpoint pill-badge label inline; active unlabeled edges show a faint midpoint hint.

### Node Shapes

6 supported shapes, defined in `types/canvas.ts` as `NODE_SHAPES`. Rectangles, pills and circles use CSS. Diamonds, hexagons and cylinders use inline SVGs scaled to the node bounds. Labels stay centered. Subtle outlines brighten to the brand accent when selected.

- `rectangle` — default general-purpose node
- `diamond` — decision / gateway
- `circle` — event / endpoint
- `pill` — service / process
- `cylinder` — database / storage
- `hexagon` — external system / boundary

### Node Editing

Selected nodes show small square resize handles, visually distinct from the round connection dots. The minimum size is 96 × 56 canvas units. Empty nodes show “Add label” in muted text. Double-clicking the center opens a textarea over the label. Text stays centered, changes sync while typing, and blur or Escape closes the editor with the latest text.

### Connection Handles

Small white circular handles appear on hover, selection, node drag and connection. Rectangles, diamonds, circles, pills and cylinders have four at the top, right, bottom and left. Hexagons have six, one at the midpoint of each side. Dragging the body moves the node. Dragging a handle draws a connection.

### Canvas Background

React Flow `<Background>` component. Canvas sits on the base background color.

## Component Library

shadcn/ui on top of Tailwind. No custom design system. Components live in `components/ui/`. Use the `shadcn` CLI to add new components rather than writing them from scratch.

## Layout Patterns

- Editor workspace: the canvas fills the window edge to edge below the compact navbar. Projects and AI Copilot float above it as inset, rounded panels with subtle shadows. Toggling either panel preserves the canvas size and graph position. On narrow screens only one sidebar opens at a time.
- Workspace canvas: React Flow dots on the base background, a pill-shaped control bar at the bottom left above the shape panel (zoom out, fit view, zoom in, divider, undo, redo), and attribution at the bottom left. On desktop the bottom-left control bar and attribution move clear of the open projects sidebar. Loading and connection error messages stay inside the workspace.
- Shape panel: a pill-shaped toolbar centered near the bottom of the canvas. On small screens it sits above the attribution and Liveblocks badge. A translucent preview follows the cursor at the current canvas zoom and uses the same shape, dimensions and center as the dropped node. It disappears when the drag ends.
- Sidebar: dark surface with a subtle border. On the editor home screen the project list remains a floating overlay. The floating AI Workspace uses indigo accents for AI Architect and Specs, a scrollable chat above a growing composer, and a demo spec card.
- Modals and dialogs: centered overlay, `rounded-3xl`, dark background with backdrop blur.
- Navbar: dark top bar with a bottom border. In a workspace, show the project name and Workspace label beside the sidebar toggle, with Save, Templates, Share and AI on the right. Save shows Saving... during a write and briefly shows Saved or Error. Only editor home shows the account menu.

## Icons

Lucide React. Stroke-based icons only — no filled variants. Icon sizes: `h-4 w-4` for inline, `h-5 w-5` for buttons, `h-8 w-8` for feature icons in empty states.
