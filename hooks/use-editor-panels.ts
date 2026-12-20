import { useState, useSyncExternalStore } from "react";

type Panel = "projects" | "ai";

const compactLayout = "(width < 64rem)";

function subscribe(onChange: () => void) {
  const query = window.matchMedia(compactLayout);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

export function useEditorPanels(inWorkspace: boolean) {
  const compact = useSyncExternalStore(
    subscribe,
    () => window.matchMedia(compactLayout).matches,
    () => false,
  );
  const [panels, setPanels] = useState({ projects: true, ai: inWorkspace });
  const [overlay, setOverlay] = useState<Panel | null>(null);

  // The home screen keeps its existing project sidebar at every width.
  const singlePanel = inWorkspace && compact;
  function setOpen(panel: Panel, open: boolean) {
    if (singlePanel) {
      setOverlay(open ? panel : null);
    } else {
      setPanels((current) => ({ ...current, [panel]: open }));
    }
  }

  return {
    projectsOpen: singlePanel ? overlay === "projects" : panels.projects,
    aiOpen: singlePanel ? overlay === "ai" : panels.ai,
    setOpen,
  };
}
