import {
  BaseEdge,
  EdgeLabelRenderer,
  getSmoothStepPath,
  useReactFlow,
  type EdgeProps,
} from "@xyflow/react";
import { useRef, useState } from "react";
import { cn } from "@/lib/utils";
import type { CanvasEdge, CanvasNode } from "@/types/canvas";
import styles from "./editor.module.css";

const labelHint = "Add label";

export function CanvasEdgeView({
  id,
  sourceX,
  sourceY,
  targetX,
  targetY,
  sourcePosition,
  targetPosition,
  data,
  selected,
  style,
  markerStart,
  markerEnd,
  interactionWidth = 24,
}: EdgeProps<CanvasEdge>) {
  const { updateEdgeData } = useReactFlow<CanvasNode, CanvasEdge>();
  const [hovered, setHovered] = useState(false);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState("");
  const committingRef = useRef(false);

  const [edgePath, labelX, labelY] = getSmoothStepPath({
    sourceX,
    sourceY,
    sourcePosition,
    targetX,
    targetY,
    targetPosition,
    borderRadius: 8,
  });

  const savedLabel = typeof data?.label === "string" ? data.label : "";
  const isActive = Boolean(selected || hovered);
  const showHint = !editing && !savedLabel && isActive;
  const showPill = !editing && Boolean(savedLabel);

  function startEditing() {
    committingRef.current = false;
    setDraft(savedLabel);
    setEditing(true);
  }

  function commitLabel() {
    if (committingRef.current) return;
    committingRef.current = true;
    const nextLabel = draft.trim();
    setEditing(false);
    if (nextLabel !== savedLabel) {
      updateEdgeData(id, { label: nextLabel });
    }
  }

  return (
    <>
      <g
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
        onDoubleClick={(event) => {
          event.stopPropagation();
          startEditing();
        }}
      >
        <BaseEdge
          id={id}
          path={edgePath}
          markerStart={markerStart}
          markerEnd={markerEnd}
          interactionWidth={interactionWidth}
          style={{ strokeLinecap: "round", ...style }}
        />
      </g>
      {(editing || showPill || showHint) && (
        <EdgeLabelRenderer>
          <div
            style={{
              transform: `translate(-50%, -50%) translate(${labelX}px, ${labelY}px)`,
            }}
            className={cn(
              "nodrag nopan nowheel",
              styles.edgeLabelWrapper,
              editing || showPill || selected ? "pointer-events-auto" : "pointer-events-none",
            )}
          >
            {editing ? (
              <div
                className={`${styles.edgeLabelGrid} rounded-full border border-brand bg-elevated px-2.5 py-0.5 text-xs font-medium text-copy-primary shadow-sm`}
                onPointerDown={(event) => event.stopPropagation()}
                onClick={(event) => event.stopPropagation()}
              >
                <span aria-hidden className="invisible whitespace-pre">
                  {draft || labelHint}
                </span>
                <input
                  autoFocus
                  type="text"
                  aria-label="Edge label"
                  placeholder={labelHint}
                  value={draft}
                  onChange={(event) => setDraft(event.target.value)}
                  onBlur={commitLabel}
                  onKeyDown={(event) => {
                    event.stopPropagation();
                    if (event.key === "Enter" || event.key === "Escape") {
                      event.preventDefault();
                      commitLabel();
                    }
                  }}
                  className="w-full min-w-0 bg-transparent text-center text-xs font-medium text-copy-primary outline-none placeholder:text-copy-muted"
                />
              </div>
            ) : (
              <button
                type="button"
                tabIndex={showPill || selected ? 0 : -1}
                onMouseEnter={() => setHovered(true)}
                onMouseLeave={() => setHovered(false)}
                onDoubleClick={(event) => {
                  event.stopPropagation();
                  startEditing();
                }}
                className={cn(
                  "rounded-full border px-2.5 py-0.5 text-xs font-medium transition-colors",
                  showPill
                    ? cn(
                        "bg-elevated text-copy-primary shadow-sm",
                        isActive ? "border-brand" : "border-surface-border-subtle",
                      )
                    : "border-dashed border-surface-border bg-surface/80 text-copy-muted",
                )}
              >
                {showPill ? savedLabel : labelHint}
              </button>
            )}
          </div>
        </EdgeLabelRenderer>
      )}
    </>
  );
}
