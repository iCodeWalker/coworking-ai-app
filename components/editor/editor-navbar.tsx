import { UserButton } from "@clerk/nextjs";
import { Check, CircleAlert, LayoutTemplate, LoaderCircle, PanelLeftClose, PanelLeftOpen, Save, Sparkles } from "lucide-react";
import type { SaveControl } from "@/hooks/use-canvas-autosave";
import { Button } from "@/components/ui/button";
import type { ProjectSummary } from "@/lib/projects";
import { ShareDialog } from "./share-dialog";

interface EditorNavbarProps {
  save: SaveControl;
  project?: ProjectSummary;
  isSidebarOpen: boolean;
  onToggleSidebar: () => void;
  isAiOpen: boolean;
  onToggleAi: () => void;
  onOpenTemplates?: () => void;
}

export function EditorNavbar({
  project, save, isSidebarOpen, onToggleSidebar, isAiOpen, onToggleAi, onOpenTemplates,
}: EditorNavbarProps) {
  const ToggleIcon = isSidebarOpen ? PanelLeftClose : PanelLeftOpen;
  const [SaveIcon, label, iconStyle] = ({
    idle: [Save, "Save", ""],
    loading: [Save, "Save", ""],
    saving: [LoaderCircle, "Saving...", "motion-safe:animate-spin"],
    saved: [Check, "Saved", "text-success"],
    error: [CircleAlert, "Error", "text-error"],
  } as const)[save.status];

  return (
    <nav
      aria-label="Editor"
      className="flex h-12 shrink-0 items-center gap-2 border-b border-surface-border bg-surface px-3"
    >
      <Button
        variant="ghost"
        size="icon"
        aria-label={isSidebarOpen ? "Close projects" : "Open projects"}
        aria-controls="project-sidebar"
        aria-expanded={isSidebarOpen}
        onClick={onToggleSidebar}
      >
        <ToggleIcon className="size-4" />
      </Button>
      <div className="min-w-0 flex-1">
        {project && (
          <>
            <h1 className="truncate text-sm leading-5 font-medium" title={project.name}>{project.name}</h1>
            <p className="text-xs text-copy-muted">Workspace</p>
          </>
        )}
      </div>
      <div className="flex shrink-0 items-center gap-2">
        {project && (
          <>
            <Button
              variant="outline"
              size="sm"
              className="h-7 gap-2 text-xs dark:bg-base"
              onClick={save.run}
              disabled={!save.run}
              aria-label={save.status === "error" ? "Canvas error. Retry" : `${label} canvas`}
              title={label}
            >
              <SaveIcon className={`size-3.5 ${iconStyle}`} aria-hidden />
              <span aria-live="polite">{label}</span>
            </Button>
            {onOpenTemplates && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-7 gap-2 text-xs dark:bg-base"
                aria-label="Starter templates"
                onClick={onOpenTemplates}
              >
                <LayoutTemplate className="size-3.5" aria-hidden />
                <span className="hidden sm:inline">Templates</span>
              </Button>
            )}
            <ShareDialog project={project} />
            <Button
              variant={isAiOpen ? "default" : "outline"}
              size="sm"
              aria-controls="ai-sidebar"
              aria-expanded={isAiOpen}
              aria-label={isAiOpen ? "Hide AI assistant" : "Show AI assistant"}
              className="h-7 gap-2 text-xs"
              onClick={onToggleAi}
            >
              <Sparkles className="size-3.5" aria-hidden />
              <span className="hidden sm:inline">AI</span>
            </Button>
          </>
        )}
        {!project && <UserButton />}
      </div>
    </nav>
  );
}
