"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { projectRoomId, workspacePath } from "@/lib/project-room";
import type { ProjectSummary } from "@/lib/projects";

type ProjectDialog =
  | { type: "create"; suffix: string }
  | { type: "rename" | "delete"; project: ProjectSummary };

function newSuffix() {
  return crypto.randomUUID().slice(-12);
}

function sendMutation(dialog: ProjectDialog, name: string) {
  const headers = { "Content-Type": "application/json" };
  if (dialog.type === "create") {
    return fetch("/api/projects", {
      method: "POST",
      headers,
      body: JSON.stringify({ name, suffix: dialog.suffix }),
    });
  }

  const url = `/api/projects/${encodeURIComponent(dialog.project.id)}`;
  if (dialog.type === "delete") return fetch(url, { method: "DELETE" });
  return fetch(url, { method: "PATCH", headers, body: JSON.stringify({ name }) });
}

function matchesRoomId(data: unknown, roomId: string) {
  if (!data || typeof data !== "object" || !("project" in data)) return false;
  const { project } = data;
  return project !== null && typeof project === "object" && "id" in project && project.id === roomId;
}

export function useProjectActions(activeProjectId?: string) {
  const router = useRouter();
  const [dialog, setDialog] = useState<ProjectDialog | null>(null);
  const [name, setName] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const roomId = dialog?.type === "create" && name.trim()
    ? projectRoomId(name, dialog.suffix)
    : "";

  function open(next: ProjectDialog) {
    setError("");
    setName(next.type === "rename" ? next.project.name : "");
    setDialog(next);
  }

  function close() {
    if (!isLoading) setDialog(null);
  }

  async function submit() {
    const value = name.trim();
    if (!dialog || isLoading || (dialog.type !== "delete" && !value)) return;

    setIsLoading(true);
    setError("");
    try {
      const response = await sendMutation(dialog, value);

      if (dialog.type === "create" && response.status === 409) {
        setDialog({ type: "create", suffix: newSuffix() });
        setError("That room ID is taken. Check the new ID and try again.");
        return;
      }
      if (!response.ok) {
        setError(response.status === 401
          ? "Your session has expired. Sign in again."
          : `Could not ${dialog.type} this project. Please try again.`);
        return;
      }

      if (dialog.type === "create") {
        if (!matchesRoomId(await response.json(), roomId)) {
          setError("Could not confirm the workspace ID. Refresh the project list.");
          return;
        }
        router.push(workspacePath(roomId));
      } else if (dialog.type === "delete" && dialog.project.id === activeProjectId) {
        router.replace("/editor");
      } else {
        router.refresh();
      }
      setDialog(null);
    } catch {
      setError("Could not reach the project service. Please try again.");
    } finally {
      setIsLoading(false);
    }
  }

  return {
    dialog, name, setName, roomId, isLoading, error, close, submit,
    createProject: () => open({ type: "create", suffix: newSuffix() }),
    renameProject: (project: ProjectSummary) => open({ type: "rename", project }),
    deleteProject: (project: ProjectSummary) => open({ type: "delete", project }),
  };
}
