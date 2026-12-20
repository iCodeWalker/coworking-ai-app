import type { NodeProps } from "@xyflow/react";
import type { CanvasNode } from "@/types/canvas";

export function CanvasNodeView({ data, selected }: NodeProps<CanvasNode>) {
  return (
    <div
      className={`grid size-full place-items-center overflow-hidden rounded-xl border bg-node-neutral px-3 text-center text-sm wrap-anywhere text-node-neutral-foreground ${
        selected ? "border-brand" : "border-copy-faint"
      }`}
    >
      {data.label}
    </div>
  );
}
