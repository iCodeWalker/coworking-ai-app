import { Panel } from "@xyflow/react";
import {
  Circle, createLucideIcon, Cylinder, Diamond, Hexagon, RectangleHorizontal, type LucideIcon,
} from "lucide-react";
import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { SHAPE_DRAG_TYPE, SHAPE_SIZES } from "@/lib/canvas-shapes";
import { NODE_SHAPES, type NodeShape } from "@/types/canvas";
import { ShapeDragPreview } from "./shape-drag-preview";
import styles from "./editor.module.css";

const PillShape = createLucideIcon("PillShape", [
  ["rect", { x: "1", y: "6", width: "22", height: "12", rx: "6", key: "outline" }],
]);

const icons: Record<NodeShape, LucideIcon> = {
  rectangle: RectangleHorizontal,
  diamond: Diamond,
  circle: Circle,
  pill: PillShape,
  cylinder: Cylinder,
  hexagon: Hexagon,
};

export function ShapePanel() {
  const [draggedShape, setDraggedShape] = useState<NodeShape | null>(null);
  const blankDragImage = useRef<HTMLSpanElement>(null);

  return (
    <Panel
      position="bottom-center"
      role="toolbar"
      aria-label="Shapes"
      className={`${styles.shapePanel} flex w-max gap-1 rounded-full border border-surface-border-subtle bg-elevated p-1.5`}
    >
      <span ref={blankDragImage} aria-hidden className="pointer-events-none absolute size-px" />
      {NODE_SHAPES.map((shape) => {
        const Icon = icons[shape];
        const label = `Drag ${shape} onto the canvas`;
        return (
          <Button
            key={shape}
            type="button"
            variant="ghost"
            size="icon-lg"
            aria-label={label}
            title={label}
            draggable
            onDragStart={({ dataTransfer }) => {
              dataTransfer.effectAllowed = "copy";
              dataTransfer.setData(SHAPE_DRAG_TYPE, JSON.stringify({ shape, ...SHAPE_SIZES[shape] }));
              if (blankDragImage.current) dataTransfer.setDragImage(blankDragImage.current, 0, 0);
              setDraggedShape(shape);
            }}
            onDragEnd={() => setDraggedShape(null)}
            className="cursor-grab text-copy-secondary hover:bg-accent-dim hover:text-brand active:cursor-grabbing"
          >
            <Icon className="size-5" aria-hidden />
          </Button>
        );
      })}
      {draggedShape && <ShapeDragPreview shape={draggedShape} />}
    </Panel>
  );
}
