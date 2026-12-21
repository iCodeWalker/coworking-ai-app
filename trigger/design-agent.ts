import { createGoogleGenerativeAI } from "@ai-sdk/google";
import { LiveList, LiveObject, Liveblocks, LiveblocksError } from "@liveblocks/node";
import { mutateFlow } from "@liveblocks/react-flow/node";
import { AbortTaskRunError, logger, metadata, schemaTask } from "@trigger.dev/sdk";
import { generateText, stepCountIs, tool } from "ai";
import { z } from "zod";
import { SHAPE_SIZES } from "@/lib/canvas-shapes";
import {
  DEFAULT_NODE_COLOR,
  NODE_COLORS,
  NODE_SHAPES,
  type CanvasEdge,
  type CanvasNode,
  type NodeColor,
  type NodeShape,
} from "@/types/canvas";
import { AI_STATUS_FEED_ID } from "@/types/tasks";

const FLOW_STORAGE_KEY = "flow";
const AI_AGENT_USER_ID = "collab-ai-agent";
const AI_USER_INFO = {
  name: "Collab AI",
  avatar: "",
  color: "var(--accent-ai-text)",
};
const GEMINI_MODEL_ID = "gemini-3.5-flash-lite";
const MIN_NODE_WIDTH = 96;
const MIN_NODE_HEIGHT = 56;
const MAX_ACTIVITY_ITEMS = 20;

const CARDINAL_HANDLES = ["top", "right", "bottom", "left"] as const;
const HEXAGON_HANDLES = [
  "top",
  "upper-right",
  "lower-right",
  "bottom",
  "lower-left",
  "upper-left",
] as const;

type AiStatusStep = "start" | "processing" | "complete" | "error";

interface CursorPoint {
  x: number;
  y: number;
}

export const designAgentPayloadSchema = z.object({
  prompt: z.string().min(1),
  roomId: z.string().min(1),
});

function getLiveblocksClient(): Liveblocks {
  const secret = process.env.LIVEBLOCKS_SECRET_KEY?.trim();
  if (!secret) {
    throw new AbortTaskRunError("LIVEBLOCKS_SECRET_KEY is not configured");
  }
  return new Liveblocks({ secret });
}

function getGoogleProvider() {
  const apiKey =
    process.env.GOOGLE_GENERATIVE_AI_API_KEY?.trim() ||
    process.env.GOOGLE_AI_API_KEY?.trim() ||
    process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw new AbortTaskRunError("Gemini API key is not configured");
  }
  return createGoogleGenerativeAI({ apiKey });
}

function resolveHandle(
  requested: string | undefined,
  shape: NodeShape | undefined,
  from: CursorPoint,
  to: CursorPoint,
): string {
  const validHandles: readonly string[] = shape === "hexagon" ? HEXAGON_HANDLES : CARDINAL_HANDLES;
  if (requested && validHandles.includes(requested)) {
    return requested;
  }

  const dx = to.x - from.x;
  const dy = to.y - from.y;
  if (shape === "hexagon") {
    if (Math.abs(dx) >= Math.abs(dy)) {
      return dx >= 0 ? "upper-right" : "upper-left";
    }
    return dy >= 0 ? "bottom" : "top";
  }

  if (Math.abs(dx) >= Math.abs(dy)) {
    return dx >= 0 ? "right" : "left";
  }
  return dy >= 0 ? "bottom" : "top";
}

function makeEdgeDefaults(): Pick<CanvasEdge, "type" | "style" | "markerEnd"> {
  return {
    type: "canvasEdge",
    style: {
      stroke: "var(--text-primary)",
      strokeWidth: 1.5,
      strokeLinecap: "round",
    },
    markerEnd: {
      type: "arrowclosed",
      width: 16,
      height: 16,
    } as CanvasEdge["markerEnd"],
  };
}

async function setAiPresence(
  liveblocks: Liveblocks,
  roomId: string,
  cursor: CursorPoint | null,
  thinking: boolean,
) {
  try {
    await liveblocks.setPresence(roomId, {
      userId: AI_AGENT_USER_ID,
      userInfo: AI_USER_INFO,
      data: {
        cursor: cursor ? { x: cursor.x, y: cursor.y } : null,
        thinking,
      },
      ttl: thinking ? 60 : 2,
    });
  } catch (error) {
    logger.warn("Failed to update AI presence", {
      roomId,
      error: error instanceof Error ? error.message : String(error),
    });
  }
}

async function ensureStatusFeed(liveblocks: Liveblocks, roomId: string) {
  try {
    const { data: feeds } = await liveblocks.getFeeds({ roomId });
    if (!feeds.some((feed) => feed.feedId === AI_STATUS_FEED_ID)) {
      await liveblocks.createFeed({ roomId, feedId: AI_STATUS_FEED_ID }).catch((error) => {
        if (!(error instanceof LiveblocksError && error.status === 409)) throw error;
      });
    }
  } catch (error) {
    logger.warn("Failed to ensure AI status feed", {
      roomId,
      error: error instanceof Error ? error.message : String(error),
    });
  }
}

async function publishAiStatus(
  liveblocks: Liveblocks,
  roomId: string,
  runId: string,
  step: AiStatusStep,
  message: string,
) {
  const timestamp = new Date().toISOString();
  const entry = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    runId,
    step,
    message,
    timestamp,
  };

  metadata
    .set("status", step)
    .set("message", message)
    .set("updatedAt", timestamp)
    .append("activity", entry);

  try {
    await liveblocks.createFeedMessage({
      roomId,
      feedId: AI_STATUS_FEED_ID,
      data: {
        text: message,
        status: step,
        task: "design",
        runId,
      },
    });

    await liveblocks.mutateStorage(roomId, ({ root }) => {
      root.set("aiStatus", new LiveObject(entry));

      const existing = root.get("aiActivity");
      const activity = existing instanceof LiveList ? existing : new LiveList([]);
      if (!(existing instanceof LiveList)) {
        root.set("aiActivity", activity);
      }
      activity.push(new LiveObject(entry));
      while (activity.length > MAX_ACTIVITY_ITEMS) {
        activity.delete(0);
      }
    });

    await liveblocks.broadcastEvent(roomId, {
      type: "ai-status",
      ...entry,
    });
  } catch (error) {
    logger.warn("Failed to publish AI status feed update", {
      roomId,
      step,
      error: error instanceof Error ? error.message : String(error),
    });
  }
}

function summarizeCanvas(nodes: readonly CanvasNode[], edges: readonly CanvasEdge[]) {
  return {
    nodes: nodes.map((node) => ({
      id: node.id,
      label: node.data.label,
      shape: node.data.shape ?? "rectangle",
      color: node.data.color ?? DEFAULT_NODE_COLOR,
      x: Math.round(node.position.x),
      y: Math.round(node.position.y),
      width: node.width ?? SHAPE_SIZES[node.data.shape ?? "rectangle"].width,
      height: node.height ?? SHAPE_SIZES[node.data.shape ?? "rectangle"].height,
    })),
    edges: edges.map((edge) => ({
      id: edge.id,
      source: edge.source,
      target: edge.target,
      sourceHandle: edge.sourceHandle ?? null,
      targetHandle: edge.targetHandle ?? null,
      label: typeof edge.data?.label === "string" ? edge.data.label : "",
    })),
  };
}

function buildSystemPrompt(): string {
  return [
    "You are Collab AI, an expert software and systems architecture diagramming assistant.",
    "You edit a shared React Flow system-design canvas using the provided tools.",
    "",
    "Allowed node shapes (with default width x height):",
    "- rectangle (160x88): general service, component, or module",
    "- diamond (168x168): decision point, router, or API gateway",
    "- circle (112x112): client, actor, user, or event trigger",
    "- pill (168x64): microservice, worker, or process",
    "- cylinder (120x144): database, cache, or persistent storage",
    "- hexagon (152x120): message broker, CDN, queue, or external boundary",
    "",
    `Allowed node colors: ${NODE_COLORS.join(", ")}. Default is "${DEFAULT_NODE_COLOR}".`,
    "Use colors meaningfully to group tiers (e.g., neutral for clients, blue/teal for core services, purple for brokers/auth, green for databases, orange/pink for external or async workers).",
    "",
    "Layout and spacing rules:",
    "- Node positions (x, y) represent the CENTER of each node.",
    "- Maintain generous spacing: 240-280 units horizontally and 170-210 units vertically between connected nodes so labels and right-angle edges never overlap.",
    "- Arrange diagrams cleanly left-to-right or top-to-bottom.",
    "- Minimum node size is 96x56.",
    "- Keep labels concise (1-3 words).",
    "- When modifying an existing canvas, reuse/update existing nodes where appropriate instead of duplicating them, and place new nodes away from existing occupied coordinates.",
    "- For edges: connect valid node IDs with source !== target. Non-hexagon shapes use handles top/right/bottom/left; hexagons use top/upper-right/lower-right/bottom/lower-left/upper-left.",
    "- Execute all required canvas mutations through tools, then summarize what you built or updated in 1-2 short sentences.",
  ].join("\n");
}

function createDesignTools(
  liveblocks: Liveblocks,
  roomId: string,
  runId: string,
  enqueue: <T>(task: () => Promise<T>) => Promise<T>,
  recordAction: () => void,
) {
  let idCounter = 0;
  const nextId = (prefix: string) => `${prefix}-${Date.now()}-${++idCounter}`;

  return {
    getCanvas: tool({
      description: "Read the current nodes and edges on the collaborative canvas.",
      inputSchema: z.object({}),
      execute: async () =>
        enqueue(async () => {
          let snapshot = {
            nodes: [] as ReturnType<typeof summarizeCanvas>["nodes"],
            edges: [] as ReturnType<typeof summarizeCanvas>["edges"],
          };
          await mutateFlow<CanvasNode, CanvasEdge>(
            { client: liveblocks, roomId, storageKey: FLOW_STORAGE_KEY },
            (flow) => {
              snapshot = summarizeCanvas(flow.nodes, flow.edges);
            },
          );
          return snapshot;
        }),
    }),

    addNode: tool({
      description: "Add a new node to the canvas.",
      inputSchema: z.object({
        id: z.string().min(1).optional(),
        label: z.string().max(80),
        shape: z.enum(NODE_SHAPES).default("rectangle"),
        color: z.enum(NODE_COLORS).default(DEFAULT_NODE_COLOR),
        x: z.number(),
        y: z.number(),
        width: z.number().optional(),
        height: z.number().optional(),
      }),
      execute: async ({ id, label, shape, color, x, y, width, height }) =>
        enqueue(async () => {
          const nodeId = id?.trim() || nextId(shape);
          const defaults = SHAPE_SIZES[shape];
          const nodeWidth =
            width !== undefined ? Math.max(MIN_NODE_WIDTH, Math.round(width)) : defaults.width;
          const nodeHeight =
            height !== undefined ? Math.max(MIN_NODE_HEIGHT, Math.round(height)) : defaults.height;
          const position = { x: Math.round(x), y: Math.round(y) };

          await setAiPresence(liveblocks, roomId, position, true);
          await mutateFlow<CanvasNode, CanvasEdge>(
            { client: liveblocks, roomId, storageKey: FLOW_STORAGE_KEY },
            (flow) => {
              flow.addNode({
                id: nodeId,
                type: "canvasNode",
                position,
                origin: [0.5, 0.5],
                width: nodeWidth,
                height: nodeHeight,
                data: {
                  label: label.trim(),
                  color: color as NodeColor,
                  shape,
                },
              });
            },
          );
          recordAction();
          await publishAiStatus(
            liveblocks,
            roomId,
            runId,
            "processing",
            `Added node: ${label.trim() || nodeId}`,
          );
          return { ok: true, id: nodeId, position, width: nodeWidth, height: nodeHeight };
        }),
    }),

    moveNode: tool({
      description: "Move an existing node to new center coordinates (x, y).",
      inputSchema: z.object({
        id: z.string().min(1),
        x: z.number(),
        y: z.number(),
      }),
      execute: async ({ id, x, y }) =>
        enqueue(async () => {
          const position = { x: Math.round(x), y: Math.round(y) };
          let movedLabel = id;
          let found = false;

          await mutateFlow<CanvasNode, CanvasEdge>(
            { client: liveblocks, roomId, storageKey: FLOW_STORAGE_KEY },
            (flow) => {
              const existing = flow.getNode(id);
              if (!existing) return;
              found = true;
              movedLabel = existing.data.label || id;
              flow.updateNode(id, { position });
            },
          );
          if (!found) return { ok: false, error: `Node ${id} not found` };

          await setAiPresence(liveblocks, roomId, position, true);
          recordAction();
          await publishAiStatus(liveblocks, roomId, runId, "processing", `Moved node: ${movedLabel}`);
          return { ok: true, id, position };
        }),
    }),

    resizeNode: tool({
      description: "Resize an existing node while enforcing minimum canvas bounds (96x56).",
      inputSchema: z.object({
        id: z.string().min(1),
        width: z.number(),
        height: z.number(),
      }),
      execute: async ({ id, width, height }) =>
        enqueue(async () => {
          const nextWidth = Math.max(MIN_NODE_WIDTH, Math.round(width));
          const nextHeight = Math.max(MIN_NODE_HEIGHT, Math.round(height));
          let label = id;
          let cursor: CursorPoint | null = null;

          await mutateFlow<CanvasNode, CanvasEdge>(
            { client: liveblocks, roomId, storageKey: FLOW_STORAGE_KEY },
            (flow) => {
              const existing = flow.getNode(id);
              if (!existing) return;
              label = existing.data.label || id;
              cursor = existing.position;
              flow.updateNode(id, { width: nextWidth, height: nextHeight });
            },
          );
          if (!cursor) return { ok: false, error: `Node ${id} not found` };

          await setAiPresence(liveblocks, roomId, cursor, true);
          recordAction();
          await publishAiStatus(liveblocks, roomId, runId, "processing", `Resized node: ${label}`);
          return { ok: true, id, width: nextWidth, height: nextHeight };
        }),
    }),

    updateNodeData: tool({
      description: "Update a node's label, shape, or color theme.",
      inputSchema: z.object({
        id: z.string().min(1),
        label: z.string().max(80).optional(),
        color: z.enum(NODE_COLORS).optional(),
        shape: z.enum(NODE_SHAPES).optional(),
      }),
      execute: async ({ id, label, color, shape }) =>
        enqueue(async () => {
          let nextLabel = id;
          let cursor: CursorPoint | null = null;

          await mutateFlow<CanvasNode, CanvasEdge>(
            { client: liveblocks, roomId, storageKey: FLOW_STORAGE_KEY },
            (flow) => {
              const existing = flow.getNode(id);
              if (!existing) return;
              cursor = existing.position;
              const patch: Partial<CanvasNode["data"]> = {};
              if (label !== undefined) patch.label = label.trim();
              if (color !== undefined) patch.color = color;
              if (shape !== undefined) patch.shape = shape;
              nextLabel = patch.label ?? (existing.data.label || id);
              flow.updateNodeData(id, patch);
            },
          );
          if (!cursor) return { ok: false, error: `Node ${id} not found` };

          await setAiPresence(liveblocks, roomId, cursor, true);
          recordAction();
          await publishAiStatus(liveblocks, roomId, runId, "processing", `Updated node: ${nextLabel}`);
          return { ok: true, id };
        }),
    }),

    deleteNode: tool({
      description: "Delete a node and any connected edges from the canvas.",
      inputSchema: z.object({
        id: z.string().min(1),
      }),
      execute: async ({ id }) =>
        enqueue(async () => {
          let label = id;
          let cursor: CursorPoint | null = null;

          await mutateFlow<CanvasNode, CanvasEdge>(
            { client: liveblocks, roomId, storageKey: FLOW_STORAGE_KEY },
            (flow) => {
              const existing = flow.getNode(id);
              if (!existing) return;
              label = existing.data.label || id;
              cursor = existing.position;
              const incidentEdgeIds = flow.edges
                .filter((edge) => edge.source === id || edge.target === id)
                .map((edge) => edge.id);
              if (incidentEdgeIds.length > 0) {
                flow.removeEdges(incidentEdgeIds);
              }
              flow.removeNode(id);
            },
          );
          if (!cursor) return { ok: false, error: `Node ${id} not found` };

          await setAiPresence(liveblocks, roomId, cursor, true);
          recordAction();
          await publishAiStatus(liveblocks, roomId, runId, "processing", `Removed node: ${label}`);
          return { ok: true, id };
        }),
    }),

    addEdge: tool({
      description: "Connect two different nodes with a directed edge and optional label.",
      inputSchema: z.object({
        id: z.string().min(1).optional(),
        source: z.string().min(1),
        target: z.string().min(1),
        sourceHandle: z.string().optional(),
        targetHandle: z.string().optional(),
        label: z.string().max(40).optional(),
      }),
      execute: async ({ id, source, target, sourceHandle, targetHandle, label }) =>
        enqueue(async () => {
          if (source === target) {
            return { ok: false, error: "Source and target nodes must be different" };
          }

          const edgeId = id?.trim() || nextId("edge");
          let summary = "";
          let midpoint: CursorPoint | null = null;
          let missingError = "";

          await mutateFlow<CanvasNode, CanvasEdge>(
            { client: liveblocks, roomId, storageKey: FLOW_STORAGE_KEY },
            (flow) => {
              const sourceNode = flow.getNode(source);
              const targetNode = flow.getNode(target);
              if (!sourceNode || !targetNode) {
                missingError = "Source or target node not found";
                return;
              }

              const resolvedSourceHandle = resolveHandle(
                sourceHandle,
                sourceNode.data.shape,
                sourceNode.position,
                targetNode.position,
              );
              const resolvedTargetHandle = resolveHandle(
                targetHandle,
                targetNode.data.shape,
                targetNode.position,
                sourceNode.position,
              );
              const trimmedLabel = label?.trim();

              flow.addEdge({
                id: edgeId,
                source,
                target,
                sourceHandle: resolvedSourceHandle,
                targetHandle: resolvedTargetHandle,
                ...makeEdgeDefaults(),
                ...(trimmedLabel ? { data: { label: trimmedLabel } } : {}),
              });

              midpoint = {
                x: Math.round((sourceNode.position.x + targetNode.position.x) / 2),
                y: Math.round((sourceNode.position.y + targetNode.position.y) / 2),
              };
              summary = `Connected ${sourceNode.data.label || source} → ${targetNode.data.label || target}`;
            },
          );
          if (missingError) return { ok: false, error: missingError };

          await setAiPresence(liveblocks, roomId, midpoint, true);
          recordAction();
          await publishAiStatus(liveblocks, roomId, runId, "processing", summary);
          return { ok: true, id: edgeId };
        }),
    }),

    deleteEdge: tool({
      description: "Remove an edge from the canvas.",
      inputSchema: z.object({
        id: z.string().min(1),
      }),
      execute: async ({ id }) =>
        enqueue(async () => {
          let found = false;
          await mutateFlow<CanvasNode, CanvasEdge>(
            { client: liveblocks, roomId, storageKey: FLOW_STORAGE_KEY },
            (flow) => {
              if (!flow.getEdge(id)) return;
              found = true;
              flow.removeEdge(id);
            },
          );
          if (!found) return { ok: false, error: `Edge ${id} not found` };

          recordAction();
          await publishAiStatus(liveblocks, roomId, runId, "processing", `Removed edge: ${id}`);
          return { ok: true, id };
        }),
    }),
  };
}

export const designAgent = schemaTask({
  id: "design-agent",
  schema: designAgentPayloadSchema,
  run: async ({ prompt, roomId }, { ctx }) => {
    const liveblocks = getLiveblocksClient();
    const google = getGoogleProvider();
    const runId = ctx.run.id;

    let queue = Promise.resolve();
    const enqueue = <T>(work: () => Promise<T>): Promise<T> => {
      const next = queue.then(work);
      queue = next.then(() => undefined, () => undefined);
      return next;
    };

    let actionCount = 0;

    try {
      await ensureStatusFeed(liveblocks, roomId);
      await setAiPresence(liveblocks, roomId, { x: 0, y: 0 }, true);
      await publishAiStatus(
        liveblocks,
        roomId,
        runId,
        "start",
        "Collab AI started designing your architecture.",
      );

      let initialSnapshot = {
        nodes: [] as ReturnType<typeof summarizeCanvas>["nodes"],
        edges: [] as ReturnType<typeof summarizeCanvas>["edges"],
      };
      await mutateFlow<CanvasNode, CanvasEdge>(
        { client: liveblocks, roomId, storageKey: FLOW_STORAGE_KEY },
        (flow) => {
          initialSnapshot = summarizeCanvas(flow.nodes, flow.edges);
        },
      );

      await publishAiStatus(
        liveblocks,
        roomId,
        runId,
        "processing",
        "Analyzing prompt and planning canvas updates...",
      );

      const result = await generateText({
        model: google(GEMINI_MODEL_ID),
        system: buildSystemPrompt(),
        prompt: [
          `User request: ${prompt}`,
          "",
          "Current canvas state (JSON):",
          JSON.stringify(initialSnapshot),
        ].join("\n"),
        tools: createDesignTools(liveblocks, roomId, runId, enqueue, () => {
          actionCount += 1;
        }),
        stopWhen: stepCountIs(12),
      });

      const summary =
        result.text.trim() ||
        `Updated canvas with ${actionCount} change${actionCount === 1 ? "" : "s"}.`;
      await publishAiStatus(liveblocks, roomId, runId, "complete", summary);

      logger.info("Design agent completed", {
        roomId,
        runId,
        actionCount,
      });

      return {
        ok: true,
        roomId,
        actionCount,
        summary,
      };
    } catch (error) {
      const message = error instanceof Error ? error.message : "Unexpected design generation error";
      logger.error("Design agent failed", { roomId, runId, error: message });
      await publishAiStatus(liveblocks, roomId, runId, "error", `Design failed: ${message}`);
      throw error;
    } finally {
      await setAiPresence(liveblocks, roomId, null, false);
    }
  },
});
