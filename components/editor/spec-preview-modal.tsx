"use client";

import { Download, FileText, LoaderCircle } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";
import { getSpecDownloadUrl, type ProjectSpecSummary } from "@/types/tasks";
import { MarkdownPreview } from "./markdown-preview";

interface SpecPreviewModalProps {
  projectId: string;
  spec: ProjectSpecSummary | null;
  onClose: () => void;
}

function formatSpecTimestamp(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
}

export function SpecPreviewModal({ projectId, spec, onClose }: SpecPreviewModalProps) {
  return (
    <Dialog
      open={Boolean(spec)}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent className="flex max-h-[85dvh] flex-col gap-4 border-surface-border bg-elevated text-copy-primary sm:max-w-2xl">
        {spec && (
          <SpecPreviewBody
            key={spec.id}
            projectId={projectId}
            spec={spec}
            onClose={onClose}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}

function SpecPreviewBody({
  projectId,
  spec,
  onClose,
}: {
  projectId: string;
  spec: ProjectSpecSummary;
  onClose: () => void;
}) {
  const [content, setContent] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const downloadUrl = getSpecDownloadUrl(projectId, spec.id);

  useEffect(() => {
    const controller = new AbortController();

    fetch(downloadUrl, { signal: controller.signal, cache: "no-store" })
      .then(async (response) => {
        if (!response.ok) {
          const data = (await response.json().catch(() => null)) as { error?: unknown } | null;
          const message =
            typeof data?.error === "string" && data.error.trim()
              ? data.error.trim()
              : "Could not load specification.";
          throw new Error(message);
        }
        return response.text();
      })
      .then((text) => {
        setError(null);
        setContent(text);
      })
      .catch((cause) => {
        if (controller.signal.aborted) return;
        setError(cause instanceof Error ? cause.message : "Could not load specification.");
      });

    return () => {
      controller.abort();
    };
  }, [downloadUrl, reloadKey]);

  const loading = content === null && error === null;

  return (
    <>
      <DialogHeader className="shrink-0 pr-8">
        <DialogTitle className="flex items-center gap-2 text-[1rem] font-semibold text-copy-primary">
          <FileText className="size-4 shrink-0 text-ai-text" aria-hidden />
          <span className="truncate">{spec.filename}</span>
        </DialogTitle>
        <DialogDescription className="text-xs text-copy-muted">
          Generated {formatSpecTimestamp(spec.createdAt)}
        </DialogDescription>
      </DialogHeader>
      <ScrollArea className="min-h-0 flex-1 overflow-hidden rounded-2xl border border-surface-border bg-base [&>[data-slot=scroll-area-viewport]]:h-auto [&>[data-slot=scroll-area-viewport]]:max-h-[calc(85dvh-10.5rem)]">
        <div className="p-4">
          {loading && (
            <p role="status" className="flex items-center justify-center gap-2 py-12 text-xs text-copy-muted">
              <LoaderCircle className="size-4 motion-safe:animate-spin" aria-hidden />
              Loading specification…
            </p>
          )}
          {error && (
            <div role="alert" className="flex flex-col items-center gap-3 py-10 text-center">
              <p className="text-sm text-error">{error}</p>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setError(null);
                  setContent(null);
                  setReloadKey((count) => count + 1);
                }}
              >
                Try again
              </Button>
            </div>
          )}
          {content !== null && <MarkdownPreview content={content} />}
        </div>
      </ScrollArea>
      <DialogFooter className="shrink-0">
        <Button variant="outline" onClick={onClose}>
          Close
        </Button>
        <Button asChild className="bg-ai text-white hover:bg-ai/90">
          <a href={downloadUrl} download={spec.filename}>
            <Download className="size-4" aria-hidden />
            Download
          </a>
        </Button>
      </DialogFooter>
    </>
  );
}
