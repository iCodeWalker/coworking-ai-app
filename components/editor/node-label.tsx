import { useReactFlow } from "@xyflow/react";
import { useState } from "react";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { DEFAULT_NODE_COLOR, NODE_COLOR_PALETTE, type CanvasNode } from "@/types/canvas";
import styles from "./editor.module.css";

interface NodeLabelProps {
  id: string;
  label: string;
  textColor?: string;
}

const placeholder = "Add label";
const defaultTextColor = NODE_COLOR_PALETTE[DEFAULT_NODE_COLOR].text;

export function NodeLabel({ id, label, textColor = defaultTextColor }: NodeLabelProps) {
  const { updateNodeData } = useReactFlow<CanvasNode>();
  const [editing, setEditing] = useState(false);

  return (
    <div className={styles.labelArea} onDoubleClick={() => setEditing(true)}>
      <div
        style={{ color: textColor }}
        className="relative max-h-full w-full overflow-hidden text-center text-sm leading-tight"
      >
        {/* Keep the label in layout so the textarea uses exactly the same bounds. */}
        <span
          aria-hidden={editing}
          className={cn(
            "block whitespace-pre-wrap wrap-anywhere",
            editing && "invisible",
            !label && "opacity-60",
          )}
        >
          {label || placeholder}
        </span>
        {editing && (
          <Textarea
            autoFocus
            aria-label="Node label"
            placeholder={placeholder}
            rows={1}
            className={`nodrag nopan nowheel ${styles.labelInput}`}
            value={label}
            onChange={(event) => updateNodeData(id, { label: event.target.value })}
            onBlur={() => setEditing(false)}
            onKeyDown={(event) => {
              event.stopPropagation();
              if (event.key === "Escape") event.currentTarget.blur();
            }}
          />
        )}
      </div>
    </div>
  );
}
