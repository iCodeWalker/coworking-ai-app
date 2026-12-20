import { NodeToolbar, Position, useReactFlow } from "@xyflow/react";
import type { CSSProperties } from "react";
import {
  DEFAULT_NODE_COLOR,
  NODE_COLOR_PALETTE,
  NODE_COLORS,
  type CanvasNode,
  type NodeColor,
} from "@/types/canvas";
import styles from "./editor.module.css";

interface NodeColorToolbarProps {
  id: string;
  color?: NodeColor;
}

interface SwatchStyle extends CSSProperties {
  "--swatch-glow": string;
}

export function NodeColorToolbar({ id, color = DEFAULT_NODE_COLOR }: NodeColorToolbarProps) {
  const { updateNodeData } = useReactFlow<CanvasNode>();
  const activeColor = color in NODE_COLOR_PALETTE ? color : DEFAULT_NODE_COLOR;

  return (
    <NodeToolbar
      position={Position.Top}
      offset={14}
      role="toolbar"
      aria-label="Node color"
      onPointerDown={(event) => event.stopPropagation()}
      className={`nodrag nopan nowheel ${styles.colorToolbar} flex w-max items-center gap-1.5 rounded-full border border-surface-border-subtle bg-elevated px-2 py-1.5`}
    >
      {NODE_COLORS.map((swatchColor) => {
        const pair = NODE_COLOR_PALETTE[swatchColor];
        const isActive = swatchColor === activeColor;
        const swatchStyle: SwatchStyle = {
          backgroundColor: pair.background,
          borderColor: pair.text,
          "--swatch-glow": pair.text,
        };

        return (
          <button
            key={swatchColor}
            type="button"
            aria-label={`${pair.label} node color`}
            aria-pressed={isActive}
            title={pair.label}
            data-active={isActive}
            style={swatchStyle}
            className={styles.colorSwatch}
            onClick={() => updateNodeData(id, { color: swatchColor })}
          />
        );
      })}
    </NodeToolbar>
  );
}
