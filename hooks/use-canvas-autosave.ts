import { createContext, useContext, useEffect, useRef } from "react";
import type { CanvasSnapshot } from "@/lib/canvas-snapshot";

export interface SaveControl {
  status: "idle" | "loading" | "saving" | "saved" | "error";
  run?: () => void;
}

export const CanvasSaveContext = createContext<(control: SaveControl) => void>(() => {});

export function useCanvasAutosave(
  projectId: string,
  { nodes, edges }: CanvasSnapshot,
  restore: (snapshot: CanvasSnapshot) => void,
) {
  const report = useContext(CanvasSaveContext);
  const initialized = useRef(false);
  const lastSaved = useRef<string | null>(null);
  const writes = useRef(Promise.resolve());
  const flush = useRef<(() => void) | null>(null);

  useEffect(() => {
    const save = () => flush.current?.();
    window.addEventListener("pagehide", save);
    return () => {
      window.removeEventListener("pagehide", save);
      save();
      report({ status: "idle" });
    };
  }, [report]);

  useEffect(() => {
    const url = `/api/projects/${encodeURIComponent(projectId)}/canvas`;
    const controller = new AbortController();
    const { signal } = controller;
    let timer: ReturnType<typeof setTimeout>;

    function showResult(status: "saved" | "error", run: () => void) {
      if (signal.aborted) return;
      report({ status, run });
      timer = setTimeout(() => report({ status: "idle", run }), 2000);
    }

    async function load() {
      clearTimeout(timer);
      report({ status: "loading" });
      try {
        const response = await fetch(url, { signal, cache: "no-store" });
        if (!response.ok) throw new Error();
        const snapshot: CanvasSnapshot | null = response.status === 204 ? null : await response.json();
        if (signal.aborted) return;
        if (snapshot) {
          if (snapshot.nodes.length || snapshot.edges.length) restore(snapshot);
          lastSaved.current = JSON.stringify(snapshot);
        }
        initialized.current = true;
        if (snapshot && (snapshot.nodes.length || snapshot.edges.length)) return;
        report({ status: "idle", run: save });
      } catch {
        showResult("error", load);
      }
    }

    function save() {
      clearTimeout(timer);
      flush.current = null;
      const body = JSON.stringify({ nodes, edges });
      if (!signal.aborted) report({ status: "saving" });
      // Serialize writes so a slower request cannot replace a newer edit.
      writes.current = writes.current.then(async () => {
        try {
          if (body !== lastSaved.current) {
            const response = await fetch(url, {
              method: "PUT",
              headers: { "Content-Type": "application/json" },
              body,
              keepalive: body.length < 16000,
            });
            if (!response.ok) throw new Error();
            lastSaved.current = body;
          }
          showResult("saved", save);
        } catch {
          lastSaved.current = null;
          showResult("error", save);
        }
      });
    }

    if (!initialized.current && !nodes.length && !edges.length) {
      void load();
    } else {
      initialized.current = true;
      report({ status: "idle", run: save });
      flush.current = save;
      timer = setTimeout(save, 1200);
    }
    return () => {
      controller.abort();
      clearTimeout(timer);
    };
  }, [projectId, nodes, edges, restore, report]);
}
