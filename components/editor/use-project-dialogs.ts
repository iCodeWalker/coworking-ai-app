import { useState, useTransition } from "react";

export interface Project {
  id: string;
  name: string;
  owned: boolean;
}

type ProjectAction =
  | { type: "create" }
  | { type: "rename" | "delete"; project: Project };

const mockProjects: Project[] = [
  { id: "store", name: "Online Store", owned: true },
  { id: "events", name: "Event Pipeline", owned: true },
  { id: "chat", name: "Team Chat", owned: false },
];

export function useProjectDialogs() {
  const [projects, setProjects] = useState(mockProjects);
  const [dialog, setDialog] = useState<ProjectAction | null>(null);
  const [name, setName] = useState("");
  const [isLoading, startTransition] = useTransition();
  const slug = name.trim().toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-|-$/g, "");

  function open(action: ProjectAction) {
    if (action.type !== "create" && !action.project.owned) return;
    setName(action.type === "rename" ? action.project.name : "");
    setDialog(action);
  }

  function close() {
    setDialog(null);
    setName("");
  }

  function submit() {
    const value = name.trim();
    if (!dialog || isLoading || (dialog.type !== "delete" && !value)) return;

    startTransition(() => {
      if (dialog.type === "create") {
        const project = { id: crypto.randomUUID(), name: value, owned: true };
        setProjects((items) => [project, ...items]);
      } else if (dialog.type === "rename") {
        setProjects((items) => items.map((item) =>
          item.id === dialog.project.id ? { ...item, name: value } : item
        ));
      } else {
        setProjects((items) => items.filter((item) => item.id !== dialog.project.id));
      }
      close();
    });
  }

  return { projects, dialog, name, setName, slug, isLoading, open, close, submit };
}
