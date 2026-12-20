import { useEffect, useRef, useState } from "react";
import { ArrowUp, Bot, Download, FileText, Sparkles, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import styles from "./editor.module.css";

interface AiSidebarProps {
  isOpen: boolean;
  onClose: () => void;
}

const starters = [
  "Design an e-commerce backend",
  "Create a chat app architecture",
  "Build a CI/CD pipeline",
];

const tabStyle = "text-copy-muted data-[state=active]:bg-ai/15! data-[state=active]:text-ai-text!";
const actionStyle = "bg-ai text-white hover:bg-ai/90";

export function AiSidebar({ isOpen, onClose }: AiSidebarProps) {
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
          <TabsTrigger value="specs" className={tabStyle}>
            <FileText aria-hidden /> Specs
          </TabsTrigger>
        </TabsList>
        <TabsContent value="architect" forceMount className="flex min-h-0 flex-col data-[state=inactive]:hidden">
          <ArchitectChat />
        </TabsContent>
        <TabsContent value="specs" className="min-h-0 overflow-y-auto p-4">
          <SpecsPreview />
        </TabsContent>
      </Tabs>
    </aside>
  );
}

function ArchitectChat() {
  const [draft, setDraft] = useState("");
  const [prompts, setPrompts] = useState<string[]>([]);
  const input = useRef<HTMLTextAreaElement>(null);
  const log = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (log.current && prompts.length) log.current.scrollTop = log.current.scrollHeight;
  }, [prompts]);

  function submit() {
    const prompt = draft.trim();
    if (!prompt) return;
    setPrompts((previous) => [...previous, prompt]);
    setDraft("");
    input.current?.focus();
  }

  return (
    <>
      <div ref={log} role="log" aria-label="Architecture chat" className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto overscroll-contain p-4">
        {prompts.length === 0 && (
          <div className="my-auto flex flex-col items-center gap-3 py-4 text-center">
            <div className="grid size-12 place-items-center rounded-2xl bg-ai/10 text-ai-text">
              <Bot className="size-6" aria-hidden />
            </div>
            <div>
              <h3 className="text-sm font-semibold">What are you building?</h3>
              <p className="mt-1 text-xs leading-relaxed text-copy-muted">
                Describe your system or start with an example.
              </p>
            </div>
            <div className="mt-2 flex flex-col items-center gap-2">
              {starters.map((starter) => (
                <Button
                  key={starter}
                  size="sm"
                  className="h-auto rounded-full! bg-subtle px-3 py-2 text-xs whitespace-normal text-ai-text hover:bg-ai/15"
                  onClick={() => {
                    setDraft(starter);
                    input.current?.focus();
                  }}
                >
                  {starter}
                </Button>
              ))}
            </div>
          </div>
        )}
        {prompts.map((prompt, index) => (
          <div key={index} className="flex flex-col gap-3 text-sm leading-relaxed">
            <p className="max-w-[90%] self-end rounded-2xl rounded-br-sm border-2 border-brand/50 bg-accent-dim px-3 py-2 whitespace-pre-wrap text-copy-primary wrap-anywhere">
              <span className="sr-only">You: </span>{prompt}
            </p>
            <p className="max-w-[90%] self-start rounded-2xl rounded-bl-sm border border-surface-border bg-elevated px-3 py-2 text-ai-text">
              <span className="sr-only">Collab AI: </span>
              This is a chat preview. AI generation is unavailable and your canvas is unchanged.
            </p>
          </div>
        ))}
      </div>
      <form
        className="relative shrink-0 border-t border-surface-border p-4"
        onSubmit={(event) => {
          event.preventDefault();
          submit();
        }}
      >
        <Textarea
          ref={input}
          aria-label="Message AI Architect"
          placeholder="Describe your architecture..."
          className="max-h-[160px] min-h-[72px] resize-none overflow-y-auto bg-elevated pr-12 text-sm focus-visible:ring-ai/30"
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={(event) => {
            if (event.key !== "Enter" || event.shiftKey || event.nativeEvent.isComposing) return;
            event.preventDefault();
            event.currentTarget.form?.requestSubmit();
          }}
        />
        <Button
          type="submit"
          size="icon-sm"
          className={cn(actionStyle, "absolute right-6 bottom-6")}
          disabled={!draft.trim()}
          aria-label="Send message"
        >
          <ArrowUp aria-hidden />
        </Button>
      </form>
    </>
  );
}

function SpecsPreview() {
  return (
    <div className="space-y-4">
      <Button disabled className={cn(actionStyle, "w-full")}>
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
