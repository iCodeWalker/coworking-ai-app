import type { ReactFlowInstance } from "@xyflow/react";
import { useEffect } from "react";
import type { CanvasEdge, CanvasNode } from "@/types/canvas";

interface UseKeyboardShortcutsOptions {
  reactFlow: ReactFlowInstance<CanvasNode, CanvasEdge>;
  onUndo: () => void;
  onRedo: () => void;
}

const ZOOM_DURATION = 200;

export function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  if (target.isContentEditable) return true;
  const tagName = target.tagName;
  return tagName === "INPUT" || tagName === "TEXTAREA" || tagName === "SELECT";
}

export function useKeyboardShortcuts({ reactFlow, onUndo, onRedo }: UseKeyboardShortcutsOptions) {
  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (isEditableTarget(event.target)) return;
      if (event.altKey) return;

      const hasModifier = event.metaKey || event.ctrlKey;
      if (!hasModifier) {
        if (event.key === "+" || event.key === "=") {
          event.preventDefault();
          void reactFlow.zoomIn({ duration: ZOOM_DURATION });
        } else if (event.key === "-") {
          event.preventDefault();
          void reactFlow.zoomOut({ duration: ZOOM_DURATION });
        }
        return;
      }

      const key = event.key.toLowerCase();
      if (key === "z" && event.shiftKey) {
        event.preventDefault();
        onRedo();
      } else if (key === "z") {
        event.preventDefault();
        onUndo();
      } else if (key === "y" && !event.shiftKey) {
        event.preventDefault();
        onRedo();
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [reactFlow, onUndo, onRedo]);
}
