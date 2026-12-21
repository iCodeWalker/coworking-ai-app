"use client";

import { LiveObject } from "@liveblocks/client";
import { useFeedMessages, useRoom } from "@liveblocks/react";
import { useRealtimeRun } from "@trigger.dev/react-hooks";
import { Download, FileText, LoaderCircle, Sparkles } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils";
import type { generateSpec } from "@/trigger/generate-spec";
import type { CanvasEdge, CanvasNode } from "@/types/canvas";
import {
  AI_CHAT_FEED_ID,
  getSpecDownloadUrl,
  parseAiChatFeedMessage,
  type ProjectSpecSummary,
  type SpecChatMessage,
} from "@/types/tasks";
import { SpecPreviewModal } from "./spec-preview-modal";

interface SpecsPanelProps {
  projectId?: string;
  roomId?: string;
  hasChatFeed?: boolean;
}

interface ActiveSpecRun {
  runId: string;
  publicToken: string;
}

const specActionStyle = "bg-ai text-white hover:bg-ai/90";

function isProjectSpecSummary(value: unknown): value is ProjectSpecSummary {
  return (
    Boolean(value) &&
    typeof value === "object" &&
    "id" in (value as object) &&
    typeof (value as ProjectSpecSummary).id === "string" &&
    "filename" in (value as object) &&
    typeof (value as ProjectSpecSummary).filename === "string" &&
    "createdAt" in (value as object) &&
    typeof (value as ProjectSpecSummary).createdAt === "string"
  );
}

function formatSpecDate(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat(undefined, {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
}

async function startSpecGenerationRun(input: {
  roomId: string;
  chatHistory: SpecChatMessage[];
  nodes: CanvasNode[];
  edges: CanvasEdge[];
}): Promise<ActiveSpecRun> {
  const specResponse = await fetch("/api/ai/spec", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
  const specData = (await specResponse.json().catch(() => null)) as {
    runId?: unknown;
    error?: unknown;
  } | null;

  if (!specResponse.ok || typeof specData?.runId !== "string" || !specData.runId.trim()) {
    const message =
      typeof specData?.error === "string" && specData.error.trim()
        ? specData.error.trim()
        : "Could not start spec generation.";
    throw new Error(message);
  }

  const runId = specData.runId.trim();
  const tokenResponse = await fetch("/api/ai/spec/token", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ runId }),
  });
  const tokenData = (await tokenResponse.json().catch(() => null)) as {
    token?: unknown;
    error?: unknown;
  } | null;

  if (!tokenResponse.ok || typeof tokenData?.token !== "string" || !tokenData.token.trim()) {
    const message =
      typeof tokenData?.error === "string" && tokenData.error.trim()
        ? tokenData.error.trim()
        : "Could not authorize spec tracking.";
    throw new Error(message);
  }

  return { runId, publicToken: tokenData.token.trim() };
}

export function SpecsPanel({ projectId, roomId, hasChatFeed = false }: SpecsPanelProps) {
  if (!projectId || !roomId) {
    return (
      <div className="space-y-4">
        <Button disabled className={cn(specActionStyle, "w-full")}>
          <Sparkles aria-hidden /> Generate Spec
        </Button>
        <p className="rounded-2xl border border-surface-border bg-elevated p-4 text-xs text-copy-muted">
          Open a project workspace to view and generate technical specifications.
        </p>
      </div>
    );
  }

  return <RoomSpecsPanel projectId={projectId} roomId={roomId} hasChatFeed={hasChatFeed} />;
}

function RoomSpecsPanel({
  projectId,
  roomId,
  hasChatFeed,
}: {
  projectId: string;
  roomId: string;
  hasChatFeed: boolean;
}) {
  const room = useRoom();
  const [specs, setSpecs] = useState<ProjectSpecSummary[]>([]);
  const [loadingList, setLoadingList] = useState(true);
  const [listError, setListError] = useState<string | null>(null);
  const [refreshCount, setRefreshCount] = useState(0);

  const [selectedSpec, setSelectedSpec] = useState<ProjectSpecSummary | null>(null);
  const [startingRun, setStartingRun] = useState(false);
  const [activeRun, setActiveRun] = useState<ActiveSpecRun | null>(null);
  const [generateError, setGenerateError] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    fetch(`/api/projects/${encodeURIComponent(projectId)}/specs`, {
      signal: controller.signal,
      cache: "no-store",
    })
      .then(async (response) => {
        const body = (await response.json().catch(() => null)) as {
          specs?: unknown;
          error?: unknown;
        } | null;

        if (!response.ok || !body || !Array.isArray(body.specs)) {
          const message =
            typeof body?.error === "string" && body.error.trim()
              ? body.error.trim()
              : "Could not load specifications.";
          throw new Error(message);
        }

        return body.specs.filter(isProjectSpecSummary);
      })
      .then((items) => {
        setListError(null);
        setSpecs(items);
        setLoadingList(false);
      })
      .catch((cause) => {
        if (controller.signal.aborted) return;
        setListError(cause instanceof Error ? cause.message : "Could not load specifications.");
        setLoadingList(false);
      });

    return () => {
      controller.abort();
    };
  }, [projectId, refreshCount]);

  const handleGenerate = useCallback(
    async (chatHistory: SpecChatMessage[]) => {
      if (startingRun || activeRun) return;

      setGenerateError(null);
      setStartingRun(true);
      try {
        const snapshot = room.getStorageSnapshot() ?? (await room.getStorage()).root;
        const flow = snapshot.get("flow");
        let nodes: CanvasNode[] = [];
        let edges: CanvasEdge[] = [];

        if (flow instanceof LiveObject) {
          const serialized = flow.toJSON() as {
            nodes?: Record<string, CanvasNode>;
            edges?: Record<string, CanvasEdge>;
          };
          nodes = Object.values(serialized.nodes ?? {});
          edges = Object.values(serialized.edges ?? {});
        }

        const nextRun = await startSpecGenerationRun({
          roomId,
          chatHistory,
          nodes,
          edges,
        });
        setActiveRun(nextRun);
      } catch (cause) {
        setGenerateError(
          cause instanceof Error && cause.message.trim()
            ? cause.message.trim()
            : "Could not start spec generation.",
        );
      } finally {
        setStartingRun(false);
      }
    },
    [room, roomId, startingRun, activeRun],
  );

  const handleRunFinished = useCallback((errorMessage: string | null) => {
    setActiveRun(null);
    if (errorMessage) {
      setGenerateError(errorMessage);
      return;
    }
    setGenerateError(null);
    setRefreshCount((count) => count + 1);
  }, []);

  const generating = startingRun || Boolean(activeRun);

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3">
      {activeRun && (
        <SpecRunMonitor
          key={activeRun.runId}
          runId={activeRun.runId}
          publicToken={activeRun.publicToken}
          onFinished={handleRunFinished}
        />
      )}
      <div className="shrink-0 space-y-2">
        {hasChatFeed ? (
          <GenerateSpecWithFeedButton generating={generating} onGenerate={handleGenerate} />
        ) : (
          <GenerateSpecButton generating={generating} onClick={() => void handleGenerate([])} />
        )}
        {generateError && (
          <p role="alert" className="text-xs text-error">
            {generateError}
          </p>
        )}
      </div>
      {listError && (
        <div
          role="alert"
          className="shrink-0 space-y-2 rounded-2xl border border-error/40 bg-error/10 p-3 text-xs text-error"
        >
          <p>{listError}</p>
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              setLoadingList(true);
              setListError(null);
              setRefreshCount((count) => count + 1);
            }}
          >
            Retry
          </Button>
        </div>
      )}
      {loadingList ? (
        <p role="status" className="flex items-center justify-center gap-2 py-8 text-xs text-copy-muted">
          <LoaderCircle className="size-3.5 motion-safe:animate-spin" aria-hidden />
          Loading specs…
        </p>
      ) : specs.length === 0 ? (
        <div className="rounded-2xl border border-surface-border bg-elevated p-4 text-center">
          <FileText className="mx-auto size-6 text-ai-text" aria-hidden />
          <h3 className="mt-2 text-sm font-medium text-copy-primary">No specs yet</h3>
          <p className="mt-1 text-xs leading-relaxed text-copy-muted">
            Generate a Markdown technical spec from the current canvas and conversation.
          </p>
        </div>
      ) : (
        <ScrollArea className="min-h-0 flex-1 overflow-hidden">
          <ul className="space-y-2 pr-2" aria-label="Generated specifications">
            {specs.map((spec) => (
              <li
                key={spec.id}
                className="flex items-center gap-1 rounded-2xl border border-surface-border bg-elevated transition-colors hover:border-surface-border-subtle"
              >
                <button
                  type="button"
                  onClick={() => setSelectedSpec(spec)}
                  className="flex min-w-0 flex-1 items-center gap-2.5 rounded-2xl px-3 py-2.5 text-left focus-visible:outline-2 focus-visible:outline-ring"
                >
                  <FileText className="size-4 shrink-0 text-ai-text" aria-hidden />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-copy-primary">
                      {spec.filename}
                    </p>
                    <time
                      dateTime={spec.createdAt}
                      className="block text-xs text-copy-muted"
                    >
                      {formatSpecDate(spec.createdAt)}
                    </time>
                  </div>
                </button>
                <Button
                  asChild
                  variant="ghost"
                  size="icon-sm"
                  className="mr-1.5 shrink-0 text-copy-muted hover:text-copy-primary"
                >
                  <a
                    href={getSpecDownloadUrl(projectId, spec.id)}
                    download={spec.filename}
                    aria-label={`Download ${spec.filename}`}
                    title="Download Markdown spec"
                  >
                    <Download className="size-4" aria-hidden />
                  </a>
                </Button>
              </li>
            ))}
          </ul>
        </ScrollArea>
      )}
      <SpecPreviewModal
        projectId={projectId}
        spec={selectedSpec}
        onClose={() => setSelectedSpec(null)}
      />
    </div>
  );
}

function GenerateSpecWithFeedButton({
  generating,
  onGenerate,
}: {
  generating: boolean;
  onGenerate: (chatHistory: SpecChatMessage[]) => Promise<void>;
}) {
  const { messages } = useFeedMessages(AI_CHAT_FEED_ID);

  function handleClick() {
    const chatHistory: SpecChatMessage[] = [];
    if (messages) {
      for (const message of messages) {
        const parsed = parseAiChatFeedMessage(message.data);
        if (parsed) chatHistory.push(parsed);
      }
    }
    void onGenerate(chatHistory);
  }

  return <GenerateSpecButton generating={generating} onClick={handleClick} />;
}

function GenerateSpecButton({
  generating,
  onClick,
}: {
  generating: boolean;
  onClick: () => void;
}) {
  return (
    <Button
      type="button"
      disabled={generating}
      aria-busy={generating}
      onClick={onClick}
      className={cn(specActionStyle, "w-full")}
    >
      {generating ? (
        <>
          <LoaderCircle className="size-4 motion-safe:animate-spin" aria-hidden />
          Generating Spec…
        </>
      ) : (
        <>
          <Sparkles className="size-4" aria-hidden />
          Generate Spec
        </>
      )}
    </Button>
  );
}

function SpecRunMonitor({
  runId,
  publicToken,
  onFinished,
}: {
  runId: string;
  publicToken: string;
  onFinished: (errorMessage: string | null) => void;
}) {
  const { run, error } = useRealtimeRun<typeof generateSpec>(runId, {
    accessToken: publicToken,
    id: runId,
    enabled: Boolean(runId && publicToken),
    skipColumns: ["payload", "output"],
  });
  const completedRef = useRef(false);
  const onFinishedRef = useRef(onFinished);

  useEffect(() => {
    onFinishedRef.current = onFinished;
  }, [onFinished]);

  useEffect(() => {
    if (completedRef.current) return;

    if (run && (run.isCompleted || Boolean(run.finishedAt))) {
      completedRef.current = true;
      if (run.isSuccess) {
        onFinishedRef.current(null);
        return;
      }

      const failureMessage =
        run.error?.message?.trim() ||
        (run.isCancelled
          ? "Spec generation was canceled."
          : "Spec generation failed. Please try again.");
      onFinishedRef.current(failureMessage);
      return;
    }

    if (error) {
      completedRef.current = true;
      onFinishedRef.current(error.message?.trim() || "Lost connection to spec run.");
    }
  }, [run, error]);

  return null;
}
