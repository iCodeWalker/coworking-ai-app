import { z } from "zod";
import { NODE_COLORS, NODE_SHAPES, type CanvasEdge, type CanvasNode } from "@/types/canvas";

export interface CanvasSnapshot {
  nodes: CanvasNode[];
  edges: CanvasEdge[];
}

// Persist graph data only. Selection, dragging and DOM measurements are transient.
const id = z.string().min(1);
export const canvasNodeSchema = z.object({
  id,
  type: z.literal("canvasNode"),
  position: z.object({ x: z.number(), y: z.number() }),
  origin: z.tuple([z.number(), z.number()]).optional(),
  width: z.number().positive().optional(),
  height: z.number().positive().optional(),
  data: z.object({
    label: z.string(),
    shape: z.enum(NODE_SHAPES).optional(),
    color: z.enum(NODE_COLORS).optional(),
  }),
});

export const canvasEdgeSchema = z.object({
  id,
  type: z.literal("canvasEdge").optional(),
  source: id,
  target: id,
  sourceHandle: z.string().nullish(),
  targetHandle: z.string().nullish(),
  data: z.object({ label: z.string().optional() }).optional(),
  style: z.object({
    stroke: z.string(),
    strokeWidth: z.number(),
    strokeLinecap: z.literal("round"),
  }).optional(),
  markerEnd: z.object({
    type: z.literal("arrowclosed"),
    width: z.number(),
    height: z.number(),
  }).optional(),
});

export const canvasSnapshotSchema = z.object({
  nodes: z.array(canvasNodeSchema),
  edges: z.array(canvasEdgeSchema),
}).refine(({ nodes, edges }) => {
  const ids = new Set(nodes.map((item) => item.id));
  return ids.size === nodes.length &&
    new Set(edges.map((item) => item.id)).size === edges.length &&
    edges.every(({ source, target }) => source !== target && ids.has(source) && ids.has(target));
});
