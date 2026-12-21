"use client";

import {
  shallow,
  useCreateFeed,
  useCreateFeedMessage,
  useFeedMessages,
  useFeeds,
  useIsInsideRoom,
  useOthers,
  useRoom,
  useSelf,
} from "@liveblocks/react";
import { useRealtimeRun } from "@trigger.dev/react-hooks";
import {
  ArrowUp,
  Bot,
  Download,
  FileText,
  LoaderCircle,
  MessageSquare,
  Sparkles,
  X,
} from "lucide-react";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import type { designAgent } from "@/trigger/design-agent";
import {
  AI_CHAT_FEED_ID,
  AI_STATUS_FEED_ID,
  ROOM_CHAT_FEED_ID,
  parseAiChatFeedMessage,
  parseAiStatusFeedMessage,
  parseRoomChatFeedMessage,
  type AiChatFeedPayload,
} from "@/types/tasks";
import styles from "./editor.module.css";

interface AiSidebarProps {
  isOpen: boolean;
  onClose: () => void;
  projectId?: string;
}

interface ChatMessageEntry {
  id: string;
  payload: AiChatFeedPayload;
}

interface ActiveDesignRun {
  runId: string;
  publicToken: string;
}

const starters = [
  "Design an e-commerce backend",
  "Create a chat app architecture",
  "Build a CI/CD pipeline",
];

const tabStyle =
  "flex-auto gap-1 px-2 text-xs text-copy-muted data-[state=active]:bg-ai/15! data-[state=active]:text-ai-text!";
const specActionStyle = "bg-ai text-white hover:bg-ai/90";
const submitActionStyle = "bg-success text-base hover:bg-success/90 disabled:opacity-40";
const ROOM_FEEDS = [AI_STATUS_FEED_ID, AI_CHAT_FEED_ID, ROOM_CHAT_FEED_ID] as const;
type ChatFeedId = typeof AI_CHAT_FEED_ID | typeof ROOM_CHAT_FEED_ID;

function createChatPayload(
  sender: string,
  role: AiChatFeedPayload["role"],
  content: string,
  senderId?: string,
): AiChatFeedPayload {
  return {
    sender,
    ...(senderId ? { senderId } : {}),
    role,
    content,
    timestamp: new Date().toISOString(),
  };
}

function formatMessageTime(value: string | number) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return new Intl.DateTimeFormat(undefined, {
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
}

async function startDesignAgentRun(input: {
  prompt: string;
  roomId: string;
  projectId: string;
}): Promise<ActiveDesignRun> {
  const designResponse = await fetch("/api/ai/design", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
  const designData = (await designResponse.json().catch(() => null)) as {
    runId?: unknown;
    publicToken?: unknown;
    token?: unknown;
    error?: unknown;
  } | null;

  if (!designResponse.ok || typeof designData?.runId !== "string" || !designData.runId.trim()) {
    const message =
      typeof designData?.error === "string" && designData.error.trim()
        ? designData.error.trim()
        : "Could not start design task.";
    throw new Error(message);
  }

  const runId = designData.runId.trim();
  let publicToken =
    typeof designData.publicToken === "string" && designData.publicToken.trim()
      ? designData.publicToken.trim()
      : typeof designData.token === "string" && designData.token.trim()
        ? designData.token.trim()
        : "";

  if (!publicToken) {
    const tokenResponse = await fetch("/api/ai/design/token", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ runId }),
    });
    const tokenData = (await tokenResponse.json().catch(() => null)) as {
      token?: unknown;
      publicToken?: unknown;
      error?: unknown;
    } | null;

    const resolvedToken =
      typeof tokenData?.publicToken === "string" && tokenData.publicToken.trim()
        ? tokenData.publicToken.trim()
        : typeof tokenData?.token === "string" && tokenData.token.trim()
          ? tokenData.token.trim()
          : "";

    if (!tokenResponse.ok || !resolvedToken) {
      const message =
        typeof tokenData?.error === "string" && tokenData.error.trim()
          ? tokenData.error.trim()
          : "Could not authorize live run tracking.";
      throw new Error(message);
    }

    publicToken = resolvedToken;
  }

  return { runId, publicToken };
}

export function AiSidebar({ isOpen, onClose, projectId }: AiSidebarProps) {
  const insideRoom = useIsInsideRoom();

  return insideRoom ? (
    <RoomAiSidebar isOpen={isOpen} onClose={onClose} projectId={projectId} />
  ) : (
    <AiSidebarShell isOpen={isOpen} onClose={onClose} isRunning={false} />
  );
}

function RoomAiSidebar({ isOpen, onClose, projectId }: AiSidebarProps) {
  const room = useRoom();
  const othersThinking = useOthers((others) =>
    others.some((other) => Boolean(other.presence?.thinking)),
  );
  const selfUser = useSelf(
    (user) => ({
      id: user.id,
      name: user.info.name,
      thinking: Boolean(user.presence?.thinking),
    }),
    shallow,
  );
  const isThinking = othersThinking || Boolean(selfUser?.thinking);
  const currentUserId = selfUser?.id;
  const senderName = selfUser?.name?.trim() || "Collaborator";

  const { feeds, isLoading: feedsLoading } = useFeeds();
  const createFeed = useCreateFeed();
  const createFeedMessage = useCreateFeedMessage();
  const attemptedFeedsRef = useRef(new Set<string>());

  const [startingRun, setStartingRun] = useState(false);
  const [activeRun, setActiveRun] = useState<ActiveDesignRun | null>(null);
  const [runError, setRunError] = useState<string | null>(null);

  const feedIds = new Set(feeds?.map((feed) => feed.feedId));
  const hasStatusFeed = feedIds.has(AI_STATUS_FEED_ID);
  const hasChatFeed = feedIds.has(AI_CHAT_FEED_ID);
  const hasRoomChatFeed = feedIds.has(ROOM_CHAT_FEED_ID);
  const feedAvailabilityRef = useRef({
    [AI_CHAT_FEED_ID]: hasChatFeed,
    [ROOM_CHAT_FEED_ID]: hasRoomChatFeed,
  });

  useEffect(() => {
    feedAvailabilityRef.current = {
      [AI_CHAT_FEED_ID]: hasChatFeed,
      [ROOM_CHAT_FEED_ID]: hasRoomChatFeed,
    };
  }, [hasChatFeed, hasRoomChatFeed]);

  useEffect(() => {
    if (feedsLoading || !feeds) return;
    for (const feedId of ROOM_FEEDS) {
      if (!feeds.some((feed) => feed.feedId === feedId) && !attemptedFeedsRef.current.has(feedId)) {
        attemptedFeedsRef.current.add(feedId);
        void createFeed(feedId).catch(() => {});
      }
    }
  }, [feedsLoading, feeds, createFeed]);

  const pushFeedMessage = useCallback(
    async (feedId: ChatFeedId, payload: AiChatFeedPayload) => {
      if (!feedAvailabilityRef.current[feedId]) {
        await createFeed(feedId).catch(() => {});
      }
      await createFeedMessage(feedId, payload);
    },
    [createFeed, createFeedMessage],
  );

  const isRunActive = startingRun || Boolean(activeRun) || isThinking;

  async function handleSubmitPrompt(prompt: string, onUserMessageSent: () => void) {
    if (isRunActive) return;

    setRunError(null);
    await pushFeedMessage(
      AI_CHAT_FEED_ID,
      createChatPayload(senderName, "user", prompt, currentUserId),
    );
    onUserMessageSent();

    setStartingRun(true);
    try {
      const nextRun = await startDesignAgentRun({
        prompt,
        roomId: room.id,
        projectId: projectId ?? room.id,
      });
      setActiveRun(nextRun);
    } catch (error) {
      const message =
        error instanceof Error && error.message.trim()
          ? error.message.trim()
          : "Could not start design task.";
      try {
        await pushFeedMessage(
          AI_CHAT_FEED_ID,
          createChatPayload("Collab AI", "assistant", `Error: ${message}`),
        );
      } catch {
        setRunError(message);
      }
    } finally {
      setStartingRun(false);
    }
  }

  async function handleSendGroupMessage(content: string, onUserMessageSent: () => void) {
    await pushFeedMessage(
      ROOM_CHAT_FEED_ID,
      createChatPayload(senderName, "user", content, currentUserId),
    );
    onUserMessageSent();
  }

  const handleRunFinished = useCallback(
    async (content: string) => {
      try {
        await pushFeedMessage(
          AI_CHAT_FEED_ID,
          createChatPayload("Collab AI", "assistant", content),
        );
      } catch {
        setRunError("Design run finished, but couldn't post the AI message to chat.");
      } finally {
        setActiveRun(null);
      }
    },
    [pushFeedMessage],
  );

  const statusStrip = isRunActive ? (
    hasStatusFeed ? (
      <FeedStatusStrip activeRunId={activeRun?.runId} />
    ) : (
      <ActiveRunStatusBar label="Starting design agent…" />
    )
  ) : null;

  return (
    <>
      {activeRun && (
        <DesignRunMonitor
          key={activeRun.runId}
          runId={activeRun.runId}
          publicToken={activeRun.publicToken}
          onFinished={handleRunFinished}
        />
      )}
      <AiSidebarShell
        isOpen={isOpen}
        onClose={onClose}
        isRunning={isRunActive}
        statusStrip={statusStrip}
        hasChatFeed={hasChatFeed}
        hasRoomChatFeed={hasRoomChatFeed}
        currentUserId={currentUserId}
        senderName={senderName}
        runError={runError}
        onClearRunError={() => setRunError(null)}
        onSubmitPrompt={handleSubmitPrompt}
        onSendGroupMessage={handleSendGroupMessage}
      />
    </>
  );
}

interface DesignRunMonitorProps {
  runId: string;
  publicToken: string;
  onFinished: (content: string) => Promise<void>;
}

function DesignRunMonitor({ runId, publicToken, onFinished }: DesignRunMonitorProps) {
  const { run, error } = useRealtimeRun<typeof designAgent>(runId, {
    accessToken: publicToken,
    id: runId,
    enabled: Boolean(runId && publicToken),
    skipColumns: ["payload", "metadata"],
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
        const summary =
          typeof run.output?.summary === "string" && run.output.summary.trim()
            ? run.output.summary.trim()
            : "Updated the canvas.";
        void onFinishedRef.current(summary);
        return;
      }

      const failureMessage =
        run.error?.message?.trim() ||
        (run.isCancelled
          ? "Design generation was canceled."
          : "Design generation failed. Please try again.");
      void onFinishedRef.current(`Error: ${failureMessage}`);
      return;
    }

    if (error) {
      completedRef.current = true;
      const errorMessage = error.message?.trim() || "Lost connection to design run.";
      void onFinishedRef.current(`Error: ${errorMessage}`);
    }
  }, [run, error]);

  return null;
}

function FeedStatusStrip({ activeRunId }: { activeRunId?: string }) {
  const { messages } = useFeedMessages(AI_STATUS_FEED_ID);
  let latestText: string | null = null;

  if (messages) {
    for (let index = messages.length - 1; index >= 0; index -= 1) {
      const parsed = parseAiStatusFeedMessage(messages[index].data);
      if (!parsed?.text) continue;

      if (activeRunId && parsed.runId) {
        if (parsed.runId === activeRunId) {
          latestText = parsed.text;
        }
        break;
      }

      if (parsed.status !== "complete" && parsed.status !== "error") {
        latestText = parsed.text;
      }
      break;
    }
  }

  return <ActiveRunStatusBar label={latestText ?? "Collab AI is working…"} />;
}

function ActiveRunStatusBar({ label }: { label: string }) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="mb-2 flex items-center gap-2 rounded-xl border border-success/30 bg-base px-3 py-1.5 text-xs text-success"
    >
      <span className="size-2 shrink-0 rounded-full bg-success motion-safe:animate-pulse" aria-hidden />
      <span className="min-w-0 flex-1 truncate">{label}</span>
    </div>
  );
}

interface AiSidebarShellProps extends AiSidebarProps {
  isRunning: boolean;
  statusStrip?: ReactNode;
  hasChatFeed?: boolean;
  hasRoomChatFeed?: boolean;
  currentUserId?: string;
  senderName?: string;
  runError?: string | null;
  onClearRunError?: () => void;
  onSubmitPrompt?: (prompt: string, onUserMessageSent: () => void) => Promise<void>;
  onSendGroupMessage?: (content: string, onUserMessageSent: () => void) => Promise<void>;
}

function AiSidebarShell({
  isOpen,
  onClose,
  isRunning,
  statusStrip,
  hasChatFeed = false,
  hasRoomChatFeed = false,
  currentUserId,
  senderName = "Collaborator",
  runError = null,
  onClearRunError,
  onSubmitPrompt,
  onSendGroupMessage,
}: AiSidebarShellProps) {
  return (
    <aside
      id="ai-sidebar"
      aria-labelledby="ai-heading"
      inert={!isOpen}
      className={cn(styles.panel, styles.copilot)}
    >
      <header className="flex shrink-0 items-center gap-3 border-b border-surface-border p-4">
        <div className="grid size-9 place-items-center rounded-xl bg-ai/15 text-ai-text">
          <Bot className="size-5" aria-hidden />
        </div>
        <div className="flex-1">
          <h2 id="ai-heading" className="text-sm font-semibold text-copy-primary">AI Workspace</h2>
          <p className="text-xs text-copy-muted">Collaborate with Collab AI</p>
        </div>
        <Button variant="ghost" size="icon-sm" aria-label="Close AI sidebar" onClick={onClose}>
          <X aria-hidden />
        </Button>
      </header>
      <Tabs defaultValue="architect" className="min-h-0 flex-1 gap-0">
        <TabsList aria-label="AI Workspace" className="mx-4 mt-4 w-auto shrink-0 bg-elevated">
          <TabsTrigger value="architect" className={tabStyle}>
            <Sparkles aria-hidden /> AI Architect
          </TabsTrigger>
          <TabsTrigger value="chat" className={tabStyle}>
            <MessageSquare aria-hidden /> Chat
          </TabsTrigger>
          <TabsTrigger value="specs" className={tabStyle}>
            <FileText aria-hidden /> Specs
          </TabsTrigger>
        </TabsList>
        <TabsContent value="architect" forceMount className="flex min-h-0 flex-col data-[state=inactive]:hidden">
          <SidebarChatTab
            feedId={AI_CHAT_FEED_ID}
            isRunning={isRunning}
            statusStrip={statusStrip}
            hasChatFeed={hasChatFeed}
            currentUserId={currentUserId}
            senderName={senderName}
            externalError={runError}
            onClearExternalError={onClearRunError}
            showStarters
            emptyTitle="What are you building?"
            emptyDescription="Describe your system or start with an example."
            placeholder="Describe your architecture..."
            busyPlaceholder="Collab AI is designing…"
            inputLabel="Message AI Architect"
            logLabel="Architecture chat"
            onSubmitMessage={onSubmitPrompt}
          />
        </TabsContent>
        <TabsContent value="chat" forceMount className="flex min-h-0 flex-col data-[state=inactive]:hidden">
          <SidebarChatTab
            feedId={ROOM_CHAT_FEED_ID}
            isRunning={false}
            hasChatFeed={hasRoomChatFeed}
            currentUserId={currentUserId}
            senderName={senderName}
            showStarters={false}
            emptyTitle="Room chat"
            emptyDescription="Chat in real time with collaborators in this workspace."
            placeholder="Message collaborators..."
            inputLabel="Message collaborators"
            logLabel="Room chat"
            onSubmitMessage={onSendGroupMessage}
          />
        </TabsContent>
        <TabsContent value="specs" className="min-h-0 overflow-y-auto p-4">
          <SpecsPreview />
        </TabsContent>
      </Tabs>
    </aside>
  );
}

interface SidebarChatTabProps {
  feedId: ChatFeedId;
  isRunning: boolean;
  statusStrip?: ReactNode;
  hasChatFeed: boolean;
  currentUserId?: string;
  senderName: string;
  externalError?: string | null;
  onClearExternalError?: () => void;
  showStarters: boolean;
  emptyTitle: string;
  emptyDescription: string;
  placeholder: string;
  busyPlaceholder?: string;
  inputLabel: string;
  logLabel: string;
  onSubmitMessage?: (content: string, onUserMessageSent: () => void) => Promise<void>;
}

function SidebarChatTab({
  feedId,
  isRunning,
  statusStrip,
  hasChatFeed,
  currentUserId,
  senderName,
  externalError = null,
  onClearExternalError,
  showStarters,
  emptyTitle,
  emptyDescription,
  placeholder,
  busyPlaceholder = "Sending…",
  inputLabel,
  logLabel,
  onSubmitMessage,
}: SidebarChatTabProps) {
  const [draft, setDraft] = useState("");
  const [localMessages, setLocalMessages] = useState<ChatMessageEntry[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [sendError, setSendError] = useState<string | null>(null);
  const input = useRef<HTMLTextAreaElement>(null);

  const busy = isRunning || submitting;
  const visibleError = sendError ?? externalError;

  async function submit() {
    const content = draft.trim();
    if (!content || busy) return;

    setSendError(null);
    onClearExternalError?.();

    if (!onSubmitMessage) {
      setLocalMessages((previous) => [
        ...previous,
        {
          id: `local-${Date.now()}-${previous.length}`,
          payload: createChatPayload(senderName, "user", content, currentUserId),
        },
      ]);
      setDraft("");
      input.current?.focus();
      return;
    }

    setSubmitting(true);
    try {
      await onSubmitMessage(content, () => {
        setDraft("");
      });
    } catch {
      setSendError("Couldn't send message. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  function handleSelectStarter(starter: string) {
    if (busy) return;
    setSendError(null);
    onClearExternalError?.();
    setDraft(starter);
    input.current?.focus();
  }

  return (
    <>
      {hasChatFeed ? (
        <RoomChatLog
          feedId={feedId}
          currentUserId={currentUserId}
          senderName={senderName}
          disabled={busy}
          showStarters={showStarters}
          emptyTitle={emptyTitle}
          emptyDescription={emptyDescription}
          logLabel={logLabel}
          onSelectStarter={handleSelectStarter}
        />
      ) : (
        <ChatMessageList
          entries={localMessages}
          currentUserId={currentUserId}
          senderName={senderName}
          disabled={busy}
          showStarters={showStarters}
          emptyTitle={emptyTitle}
          emptyDescription={emptyDescription}
          logLabel={logLabel}
          onSelectStarter={handleSelectStarter}
        />
      )}
      <form
        className="relative shrink-0 border-t border-surface-border p-4"
        onSubmit={(event) => {
          event.preventDefault();
          void submit();
        }}
      >
        {statusStrip}
        {visibleError && (
          <p role="alert" className="mb-2 text-xs text-error">
            {visibleError}
          </p>
        )}
        <div className="relative">
          <Textarea
            ref={input}
            aria-label={inputLabel}
            placeholder={busy ? busyPlaceholder : placeholder}
            disabled={busy}
            className="max-h-[160px] min-h-[72px] resize-none overflow-y-auto bg-elevated pr-12 text-sm focus-visible:ring-success/30"
            value={draft}
            onChange={(event) => {
              if (sendError) setSendError(null);
              if (externalError) onClearExternalError?.();
              setDraft(event.target.value);
            }}
            onKeyDown={(event) => {
              if (event.key !== "Enter" || event.shiftKey || event.nativeEvent.isComposing) return;
              event.preventDefault();
              event.currentTarget.form?.requestSubmit();
            }}
          />
          <Button
            type="submit"
            size="icon-sm"
            className={cn(submitActionStyle, "absolute right-2 bottom-2")}
            disabled={!draft.trim() || busy}
            aria-busy={busy}
            aria-label={busy ? "Sending message" : "Send message"}
          >
            {busy ? (
              <LoaderCircle className="size-4 motion-safe:animate-spin" aria-hidden />
            ) : (
              <ArrowUp aria-hidden />
            )}
          </Button>
        </div>
      </form>
    </>
  );
}

interface RoomChatLogProps {
  feedId: ChatFeedId;
  currentUserId?: string;
  senderName: string;
  disabled: boolean;
  showStarters: boolean;
  emptyTitle: string;
  emptyDescription: string;
  logLabel: string;
  onSelectStarter: (starter: string) => void;
}

function RoomChatLog({
  feedId,
  currentUserId,
  senderName,
  disabled,
  showStarters,
  emptyTitle,
  emptyDescription,
  logLabel,
  onSelectStarter,
}: RoomChatLogProps) {
  const { messages, error, isLoading } = useFeedMessages(feedId);
  const parseFeedMessage =
    feedId === ROOM_CHAT_FEED_ID ? parseRoomChatFeedMessage : parseAiChatFeedMessage;
  const entries: ChatMessageEntry[] = [];

  if (messages) {
    for (const message of messages) {
      const parsed = parseFeedMessage(message.data);
      if (parsed) {
        entries.push({ id: message.id, payload: parsed });
      }
    }
  }

  return (
    <ChatMessageList
      entries={entries}
      currentUserId={currentUserId}
      senderName={senderName}
      disabled={disabled}
      showStarters={showStarters}
      emptyTitle={emptyTitle}
      emptyDescription={emptyDescription}
      logLabel={logLabel}
      isLoading={Boolean(isLoading && !messages)}
      loadError={error ? "Couldn't load chat messages." : null}
      onSelectStarter={onSelectStarter}
    />
  );
}

interface ChatMessageListProps {
  entries: ChatMessageEntry[];
  currentUserId?: string;
  senderName: string;
  disabled: boolean;
  showStarters: boolean;
  emptyTitle: string;
  emptyDescription: string;
  logLabel: string;
  isLoading?: boolean;
  loadError?: string | null;
  onSelectStarter: (starter: string) => void;
}

function ChatMessageList({
  entries,
  currentUserId,
  senderName,
  disabled,
  showStarters,
  emptyTitle,
  emptyDescription,
  logLabel,
  isLoading = false,
  loadError = null,
  onSelectStarter,
}: ChatMessageListProps) {
  const log = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (log.current && entries.length) {
      log.current.scrollTop = log.current.scrollHeight;
    }
  }, [entries.length]);

  return (
    <div
      ref={log}
      role="log"
      aria-label={logLabel}
      className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto overscroll-contain p-4"
    >
      {loadError && (
        <p role="alert" className="rounded-xl border border-error/40 bg-error/10 px-3 py-2 text-xs text-error">
          {loadError}
        </p>
      )}
      {isLoading && entries.length === 0 && (
        <p role="status" className="my-auto flex items-center justify-center gap-2 text-xs text-copy-muted">
          <LoaderCircle className="size-3.5 motion-safe:animate-spin" aria-hidden />
          Loading chat…
        </p>
      )}
      {!isLoading && entries.length === 0 && (
        <div className="my-auto flex flex-col items-center gap-3 py-4 text-center">
          <div className="grid size-12 place-items-center rounded-2xl bg-ai/10 text-ai-text">
            {showStarters ? (
              <Bot className="size-6" aria-hidden />
            ) : (
              <MessageSquare className="size-6" aria-hidden />
            )}
          </div>
          <div>
            <h3 className="text-sm font-semibold">{emptyTitle}</h3>
            <p className="mt-1 text-xs leading-relaxed text-copy-muted">
              {emptyDescription}
            </p>
          </div>
          {showStarters && (
            <div className="mt-2 flex flex-col items-center gap-2">
              {starters.map((starter) => (
                <Button
                  key={starter}
                  size="sm"
                  disabled={disabled}
                  className="h-auto rounded-full! bg-subtle px-3 py-2 text-xs whitespace-normal text-ai-text hover:bg-ai/15"
                  onClick={() => onSelectStarter(starter)}
                >
                  {starter}
                </Button>
              ))}
            </div>
          )}
        </div>
      )}
      {entries.map(({ id, payload }) => {
        const isUser = payload.role === "user";
        const isOwn =
          isUser &&
          (payload.senderId
            ? payload.senderId === currentUserId
            : payload.sender === senderName);
        const isErrorMessage = !isUser && payload.content.startsWith("Error:");
        const timeText = formatMessageTime(payload.timestamp);

        return (
          <article
            key={id}
            className={cn(
              "flex max-w-[90%] flex-col gap-1 rounded-2xl px-3 py-2 text-sm leading-relaxed",
              isOwn
                ? "self-end rounded-br-sm bg-success text-base"
                : cn(
                    "self-start rounded-bl-sm border bg-elevated text-copy-primary",
                    isErrorMessage ? "border-error/40" : "border-surface-border",
                  ),
            )}
          >
            <header className="flex items-baseline justify-between gap-3 text-[11px]">
              <span className={cn("font-medium", isOwn ? "text-base" : "text-copy-secondary")}>
                {payload.sender}
              </span>
              <time
                dateTime={typeof payload.timestamp === "string" ? payload.timestamp : undefined}
                title={String(payload.timestamp)}
                className={cn("shrink-0", isOwn ? "text-base/75" : "text-copy-muted")}
              >
                {timeText}
              </time>
            </header>
            <p className="whitespace-pre-wrap wrap-anywhere">{payload.content}</p>
          </article>
        );
      })}
    </div>
  );
}

function SpecsPreview() {
  return (
    <div className="space-y-4">
      <Button disabled className={cn(specActionStyle, "w-full")}>
        <Sparkles aria-hidden /> Generate Spec
      </Button>
      <article className="rounded-2xl border border-surface-border bg-elevated p-4">
        <div className="flex items-center gap-2">
          <FileText className="size-4 shrink-0 text-ai-text" aria-hidden />
          <h3 className="flex-1 text-sm font-medium">Checkout API</h3>
          <span className="rounded-full bg-subtle px-2 py-1 text-xs text-copy-secondary">Demo</span>
        </div>
        <p className="my-3 text-xs leading-relaxed text-copy-secondary">
          The checkout service reserves inventory, authorizes payment and publishes an order event for fulfillment.
        </p>
        <Button variant="outline" size="sm" disabled>
          <Download aria-hidden /> Download
        </Button>
      </article>
    </div>
  );
}
