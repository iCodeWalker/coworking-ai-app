import { MessagesSquare, Sparkles, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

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
      className={cn(
        "absolute inset-y-3 right-3 z-10 flex w-80 max-w-[calc(100%-1.5rem)] flex-col overflow-y-auto rounded-2xl border border-surface-border bg-surface/95 shadow-xl backdrop-blur-md transition-transform duration-200 motion-reduce:transition-none",
        !isOpen && "translate-x-[calc(100%+1rem)] shadow-none",
      )}
    >
      <header className="flex items-center justify-between border-b border-surface-border p-4">
        <h2 id="ai-heading" className="flex items-center gap-2 text-lg font-semibold">
          <Sparkles className="size-5 text-ai-text" aria-hidden />
          AI assistant
        </h2>
        <Button variant="ghost" size="icon" aria-label="Close AI sidebar" onClick={onClose}>
          <X className="size-5 text-copy-secondary" />
        </Button>
      </header>
      <div className="grid flex-1 place-content-center justify-items-center gap-3 p-6 text-center">
        <MessagesSquare className="size-8 text-copy-muted" aria-hidden />
        <p className="text-sm text-copy-secondary">AI chat is coming soon.</p>
      </div>
    </aside>
  );
}
