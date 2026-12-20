import { Panel, type ReactFlowInstance } from "@xyflow/react";
import { Maximize2, Redo2, Undo2, ZoomIn, ZoomOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { CanvasEdge, CanvasNode } from "@/types/canvas";
import styles from "./editor.module.css";

interface CanvasControlsProps {
  reactFlow: ReactFlowInstance<CanvasNode, CanvasEdge>;
  onUndo: () => void;
  onRedo: () => void;
  canUndo: boolean;
  canRedo: boolean;
}

const ZOOM_DURATION = 200;

export function CanvasControls({
  reactFlow,
  onUndo,
  onRedo,
  canUndo,
  canRedo,
}: CanvasControlsProps) {
  return (
    <Panel
      position="bottom-left"
      role="toolbar"
      aria-label="Canvas controls"
      className={`${styles.controlBar} flex w-max items-center gap-1 rounded-full border border-surface-border-subtle bg-elevated p-1`}
    >
      <div role="group" aria-label="Zoom controls" className="flex items-center gap-0.5">
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label="Zoom out"
          title="Zoom out (-)"
          onClick={() => void reactFlow.zoomOut({ duration: ZOOM_DURATION })}
          className="text-copy-secondary hover:bg-accent-dim hover:text-brand"
        >
          <ZoomOut className="size-4" aria-hidden />
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label="Fit view"
          title="Fit view"
          onClick={() => {
            if (reactFlow.getNodes().length) void reactFlow.fitView({ duration: ZOOM_DURATION });
          }}
          className="text-copy-secondary hover:bg-accent-dim hover:text-brand"
        >
          <Maximize2 className="size-4" aria-hidden />
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label="Zoom in"
          title="Zoom in (+)"
          onClick={() => void reactFlow.zoomIn({ duration: ZOOM_DURATION })}
          className="text-copy-secondary hover:bg-accent-dim hover:text-brand"
        >
          <ZoomIn className="size-4" aria-hidden />
        </Button>
      </div>

      <span aria-hidden className="mx-0.5 h-5 w-px bg-surface-border-subtle" />

      <div role="group" aria-label="History controls" className="flex items-center gap-0.5">
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label="Undo"
          title="Undo"
          disabled={!canUndo}
          onClick={onUndo}
          className="text-copy-secondary hover:bg-accent-dim hover:text-brand disabled:text-copy-faint disabled:opacity-35"
        >
          <Undo2 className="size-4" aria-hidden />
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label="Redo"
          title="Redo"
          disabled={!canRedo}
          onClick={onRedo}
          className="text-copy-secondary hover:bg-accent-dim hover:text-brand disabled:text-copy-faint disabled:opacity-35"
        >
          <Redo2 className="size-4" aria-hidden />
        </Button>
      </div>
    </Panel>
  );
}
