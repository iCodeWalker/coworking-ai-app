import type { Edge, Node } from "@xyflow/react";

export const NODE_COLORS = [
  "neutral", "blue", "purple", "orange", "red", "pink", "green", "teal",
] as const;

export const NODE_SHAPES = [
  "rectangle", "diamond", "circle", "pill", "cylinder", "hexagon",
] as const;

export interface CanvasNodeData extends Record<string, unknown> {
  label: string;
  color?: (typeof NODE_COLORS)[number];
  shape?: (typeof NODE_SHAPES)[number];
}

export type CanvasNode = Node<CanvasNodeData, "canvasNode">;
export type CanvasEdge = Edge<Record<string, unknown>, "canvasEdge">;
