import type { Edge, Node } from "@xyflow/react";

export const NODE_COLORS = [
  "neutral", "blue", "purple", "orange", "red", "pink", "green", "teal",
] as const;

export const NODE_SHAPES = [
  "rectangle", "diamond", "circle", "pill", "cylinder", "hexagon",
] as const;

export type NodeColor = (typeof NODE_COLORS)[number];
export type NodeShape = (typeof NODE_SHAPES)[number];
export const DEFAULT_NODE_COLOR: NodeColor = NODE_COLORS[0];

export interface NodeColorPair {
  label: string;
  background: string;
  text: string;
}

export const NODE_COLOR_PALETTE: Record<NodeColor, NodeColorPair> = {
  neutral: {
    label: "Neutral",
    background: "var(--node-neutral)",
    text: "var(--node-neutral-foreground)",
  },
  blue: { label: "Blue", background: "#10233D", text: "#52A8FF" },
  purple: { label: "Purple", background: "#2E1938", text: "#BF7AF0" },
  orange: { label: "Orange", background: "#331B00", text: "#FF990A" },
  red: { label: "Red", background: "#3C1618", text: "#FF6166" },
  pink: { label: "Pink", background: "#3A1726", text: "#F75F8F" },
  green: { label: "Green", background: "#0F2E18", text: "#62C073" },
  teal: { label: "Teal", background: "#062822", text: "#0AC7B4" },
};

export function getNodeColorPair(color?: NodeColor): NodeColorPair {
  return color && color in NODE_COLOR_PALETTE
    ? NODE_COLOR_PALETTE[color]
    : NODE_COLOR_PALETTE[DEFAULT_NODE_COLOR];
}

export interface CanvasNodeData extends Record<string, unknown> {
  label: string;
  color?: NodeColor;
  shape?: NodeShape;
}

export interface CanvasEdgeData extends Record<string, unknown> {
  label?: string;
}

export type CanvasNode = Node<CanvasNodeData, "canvasNode">;
export type CanvasEdge = Edge<CanvasEdgeData, "canvasEdge">;
