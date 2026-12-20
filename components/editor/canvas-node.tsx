import { Handle, NodeResizer, Position, useUpdateNodeInternals, type NodeProps } from "@xyflow/react";
import { useEffect, type ReactNode } from "react";
import { getNodeColorPair, type CanvasNode, type NodeColor, type NodeShape } from "@/types/canvas";
import { NodeColorToolbar } from "./node-color-toolbar";
import { NodeLabel } from "./node-label";
import styles from "./editor.module.css";

interface NodeShapeProps {
  shape?: NodeShape;
  color?: NodeColor;
  children?: ReactNode;
  selected?: boolean;
}

const corners = {
  rectangle: "rounded-xl",
  pill: "rounded-full",
  circle: "rounded-[50%]",
};

function ShapeOutline({ shape, fill }: { shape: NodeShape; fill: string }) {
  if (shape === "rectangle" || shape === "pill" || shape === "circle") {
    return (
      <div
        style={{ backgroundColor: fill }}
        className={`absolute inset-0 border border-current ${corners[shape]}`}
      />
    );
  }

  return (
    <svg
      aria-hidden
      viewBox="0 0 100 100"
      preserveAspectRatio="none"
      strokeLinejoin="round"
      style={{ fill }}
      className="absolute inset-0 size-full overflow-visible stroke-current [&>*]:[vector-effect:non-scaling-stroke]"
    >
      {shape === "diamond" && <polygon points="50,0 100,50 50,100 0,50" />}
      {shape === "hexagon" && <polygon points="20,0 80,0 100,50 80,100 20,100 0,50" />}
      {shape === "cylinder" && (
        <>
          <path d="M0 12V88A50 12 0 0 0 100 88V12" />
          <ellipse cx="50" cy="12" rx="50" ry="12" />
        </>
      )}
    </svg>
  );
}

export function CanvasNodeShape({ shape = "rectangle", color, children, selected }: NodeShapeProps) {
  const { background } = getNodeColorPair(color);

  return (
    <div
      data-shape={shape}
      className={`relative grid size-full place-items-center ${selected ? "text-brand" : "text-copy-faint"}`}
    >
      <ShapeOutline shape={shape} fill={background} />
      {children}
    </div>
  );
}

const cardinalHandles = [
  ["top", Position.Top],
  ["right", Position.Right],
  ["bottom", Position.Bottom],
  ["left", Position.Left],
] as const;

const hexagonHandles = [
  ["top", Position.Top],
  ["upper-right", Position.Right],
  ["lower-right", Position.Right],
  ["bottom", Position.Bottom],
  ["lower-left", Position.Left],
  ["upper-left", Position.Left],
] as const;

export function CanvasNodeView({ id, data, selected, dragging, isConnectable }: NodeProps<CanvasNode>) {
  const handles = data.shape === "hexagon" ? hexagonHandles : cardinalHandles;
  const { text } = getNodeColorPair(data.color);
  const updateNodeInternals = useUpdateNodeInternals();
  useEffect(() => {
    updateNodeInternals(id);
  }, [id, handles, updateNodeInternals]);

  return (
    <div className={styles.node} data-active={selected || dragging}>
      <NodeColorToolbar id={id} color={data.color} />
      <CanvasNodeShape shape={data.shape} color={data.color} selected={selected}>
        <NodeLabel id={id} label={data.label} textColor={text} />
      </CanvasNodeShape>
      <NodeResizer
        isVisible={selected}
        minWidth={96}
        minHeight={56}
        handleClassName={styles.resizeHandle}
        lineClassName={styles.resizeLine}
      />
      {handles.map(([handleId, position]) => (
        <Handle
          key={handleId}
          id={handleId}
          type="source"
          position={position}
          isConnectable={isConnectable}
          isConnectableStart={isConnectable}
          isConnectableEnd={isConnectable}
          className={styles.handle}
        />
      ))}
    </div>
  );
}
