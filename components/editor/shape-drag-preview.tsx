import { useReactFlow, ViewportPortal, type XYPosition } from "@xyflow/react";
import { useEffect, useState } from "react";
import { SHAPE_SIZES } from "@/lib/canvas-shapes";
import type { NodeShape } from "@/types/canvas";
import { CanvasNodeShape } from "./canvas-node";

interface ShapeDragPreviewProps {
  shape: NodeShape;
}

export function ShapeDragPreview({ shape }: ShapeDragPreviewProps) {
  const { screenToFlowPosition } = useReactFlow();
  const [position, setPosition] = useState<XYPosition | null>(null);

  useEffect(() => {
    function followCursor(event: DragEvent) {
      setPosition(screenToFlowPosition({ x: event.clientX, y: event.clientY }));
    }

    window.addEventListener("dragover", followCursor);
    return () => window.removeEventListener("dragover", followCursor);
  }, [screenToFlowPosition]);

  if (!position) return null;
  const { width, height } = SHAPE_SIZES[shape];

  return (
    <ViewportPortal>
      <svg
        aria-hidden
        className="pointer-events-none absolute inset-0 z-10 size-full overflow-visible opacity-65"
      >
        <foreignObject
          x={position.x - width / 2}
          y={position.y - height / 2}
          width={width}
          height={height}
        >
          <CanvasNodeShape shape={shape} selected />
        </foreignObject>
      </svg>
    </ViewportPortal>
  );
}
