"use client";

import { useEffect, useState } from "react";
import type { Collaborator } from "@/lib/collaborators";
import { workspacePath } from "@/lib/project-room";

interface ProjectSharing {
  isOwner: boolean;
  collaborators: Collaborator[];
}

function isCollaborator(value: unknown): value is Collaborator {
  return !!value && typeof value === "object" && "email" in value && typeof value.email === "string"
    && (!("name" in value) || typeof value.name === "string")
    && (!("imageUrl" in value) || typeof value.imageUrl === "string");
}

async function requestSharing(url: string, options: RequestInit): Promise<ProjectSharing> {
  const response = await fetch(url, options);
  const body: unknown = await response.json().catch(() => null);
  if (!response.ok || !body || typeof body !== "object") {
    if (body && typeof body === "object" && "error" in body && typeof body.error === "string") {
      throw new Error(body.error);
    }
    throw new Error("Could not access the collaborator list. Please try again.");
  }
  if (!("isOwner" in body) || typeof body.isOwner !== "boolean" ||
      !("collaborators" in body) || !Array.isArray(body.collaborators) ||
      !body.collaborators.every(isCollaborator)) {
    throw new Error("Could not read the collaborator list.");
  }
  return { isOwner: body.isOwner, collaborators: body.collaborators };
}

export function useProjectSharing(projectId: string) {
  const url = `/api/projects/${encodeURIComponent(projectId)}/collaborators`;
  const [sharing, setSharing] = useState<ProjectSharing | null>(null);
  const [email, setEmail] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    requestSharing(url, { signal: controller.signal })
      .then(setSharing)
      .catch(() => {
        if (!controller.signal.aborted) setError("Could not load collaborators. Reopen the dialog to try again.");
      });
    return () => controller.abort();
  }, [url]);

  useEffect(() => {
    if (!copied) return;
    const timer = window.setTimeout(() => setCopied(false), 2000);
    return () => window.clearTimeout(timer);
  }, [copied]);

  async function changeAccess(method: "POST" | "DELETE", address: string) {
    if (!sharing?.isOwner || pending || !address.trim()) return;
    setPending(true);
    setError("");
    try {
      const updated = await requestSharing(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: address.trim() }),
      });
      setSharing(updated);
      if (method === "POST") setEmail("");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not update access. Please try again.");
    } finally {
      setPending(false);
    }
  }

  async function copyLink() {
    if (!sharing?.isOwner) return;
    setError("");
    try {
      const link = new URL(workspacePath(projectId), window.location.origin);
      await navigator.clipboard.writeText(link.href);
      setCopied(true);
    } catch {
      setError("Could not copy the link. Copy the workspace address from your browser.");
    }
  }

  return {
    sharing, email, setEmail, pending, error, copied, copyLink,
    invite: () => changeAccess("POST", email),
    remove: (address: string) => changeAccess("DELETE", address),
  };
}
