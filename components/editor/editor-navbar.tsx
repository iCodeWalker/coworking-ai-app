import { UserButton } from "@clerk/nextjs";
import { PanelLeftClose, PanelLeftOpen, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { ProjectSummary } from "@/lib/projects";
import { ShareDialog } from "./share-dialog";

interface EditorNavbarProps {
  project?: ProjectSummary;
  isSidebarOpen: boolean;
  onToggleSidebar: () => void;
  isAiOpen: boolean;
  onToggleAi: () => void;
}

export function EditorNavbar({
  project, isSidebarOpen, onToggleSidebar, isAiOpen, onToggleAi,
}: EditorNavbarProps) {
  const ToggleIcon = isSidebarOpen ? PanelLeftClose : PanelLeftOpen;

  return (
    <nav
      aria-label="Editor"
      className="grid h-14 shrink-0 grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2 border-b border-surface-border bg-surface px-3 lg:grid-cols-3"
    >
      <div>
        <Button
          variant="ghost"
          size="icon"
          aria-label={isSidebarOpen ? "Close projects" : "Open projects"}
          aria-controls="project-sidebar"
          aria-expanded={isSidebarOpen}
          onClick={onToggleSidebar}
        >
          <ToggleIcon className="size-5" />
        </Button>
      </div>
      <div className="min-w-0 lg:text-center">
        {project && (
          <h1 className="truncate text-sm font-semibold" title={project.name}>{project.name}</h1>
        )}
      </div>
      <div className="flex items-center gap-1 justify-self-end sm:gap-3">
        {project && (
          <>
            <ShareDialog project={project} />
            <Button
              variant="ghost"
              size="sm"
              aria-controls="ai-sidebar"
              aria-expanded={isAiOpen}
              aria-label={isAiOpen ? "Hide AI assistant" : "Show AI assistant"}
              className="text-ai-text aria-expanded:bg-ai/15 hover:text-ai-text"
              onClick={onToggleAi}
            >
              <Sparkles className="size-4" aria-hidden />
              <span className="hidden sm:inline">AI</span>
            </Button>
          </>
        )}
        <UserButton />
      </div>
    </nav>
  );
}
