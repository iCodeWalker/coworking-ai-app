import { DEFAULT_NODE_COLOR, NODE_SHAPES, type CanvasNode, type NodeShape } from "@/types/canvas";

export const SHAPE_DRAG_TYPE = "application/x-ghost-ai-shape";

interface ShapeSize {
  width: number;
  height: number;
}

export const SHAPE_SIZES: Record<NodeShape, ShapeSize> = {
  rectangle: { width: 160, height: 88 },
  diamond: { width: 168, height: 168 },
  circle: { width: 112, height: 112 },
  pill: { width: 168, height: 64 },
  cylinder: { width: 120, height: 144 },
  hexagon: { width: 152, height: 120 },
};

interface ShapePayload extends ShapeSize {
  shape: NodeShape;
}

export function readShapePayload(value: string): ShapePayload | null {
  let input: unknown;
  try {
    input = JSON.parse(value);
  } catch {
    return null;
  }

  if (!input || typeof input !== "object" || !("shape" in input)) return null;
  const shape = NODE_SHAPES.find((name) => name === input.shape);
  if (!shape) return null;

  const { width, height } = SHAPE_SIZES[shape];
  if (!("width" in input) || input.width !== width || !("height" in input) || input.height !== height) {
    return null;
  }
  return { shape, width, height };
}

let nodeCounter = 0;

export function createCanvasNode(
  { shape, width, height }: ShapePayload,
  position: CanvasNode["position"],
): CanvasNode {
  return {
    id: `${shape}-${Date.now()}-${++nodeCounter}`,
    type: "canvasNode",
    position,
    origin: [0.5, 0.5],
    width,
    height,
    data: { label: "", color: DEFAULT_NODE_COLOR, shape },
  };
}
