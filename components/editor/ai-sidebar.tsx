import { Bot, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import styles from "./editor.module.css";

interface AiSidebarProps {
  isOpen: boolean;
  onClose: () => void;
}

export function AiSidebar({ isOpen, onClose }: AiSidebarProps) {
  return (
    <aside
      id="ai-sidebar"
      aria-labelledby="ai-heading"
      inert={!isOpen}
      className={cn(styles.panel, styles.copilot)}
    >
      <header className="flex items-center justify-between border-b border-surface-border p-4">
        <div>
          <h2 id="ai-heading" className="text-sm font-medium">AI Copilot</h2>
          <p className="text-xs text-copy-muted">Placeholder panel</p>
        </div>
        <Button variant="ghost" size="icon-sm" aria-label="Close AI sidebar" title="Close AI sidebar" onClick={onClose}>
          <Sparkles className="size-4 text-ai-text" aria-hidden />
        </Button>
      </header>
      <div className="flex flex-1 flex-col justify-between gap-5 p-5">
        <div className="flex items-center gap-3 rounded-3xl border border-surface-border bg-elevated p-4">
          <div className="grid size-8 shrink-0 place-items-center rounded-full bg-ai/10">
            <Bot className="size-4 text-ai-text" aria-hidden />
          </div>
          <div>
            <h3 className="text-sm font-medium">Chat surface pending</h3>
            <p className="mt-1 text-xs leading-relaxed text-copy-muted">
              You can toggle this panel now. Messaging and AI generation are coming later.
            </p>
          </div>
        </div>
        <div className="rounded-3xl border border-dashed border-surface-border bg-base p-4">
          <h3 className="text-xs font-medium tracking-widest text-copy-muted uppercase">Future hooks</h3>
          <p className="mt-2 text-sm leading-6 text-copy-muted">
            The prompt composer, run status, and architecture guidance will appear here.
          </p>
        </div>
      </div>
    </aside>
  );
}
