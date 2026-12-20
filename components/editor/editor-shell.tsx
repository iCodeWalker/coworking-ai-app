"use client";

import type { ReactNode } from "react";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useEditorPanels } from "@/hooks/use-editor-panels";
import { useProjectActions } from "@/hooks/use-project-actions";
import type { EditorProjects, ProjectSummary } from "@/lib/projects";
import { AiSidebar } from "./ai-sidebar";
import { EditorNavbar } from "./editor-navbar";
import { ProjectDialog } from "./project-dialog";
import { ProjectSidebar } from "./project-sidebar";
import styles from "./editor.module.css";

interface EditorShellProps extends EditorProjects {
  activeProject?: ProjectSummary;
  children?: ReactNode;
}

export function EditorShell({
  ownedProjects, sharedProjects, activeProject, children,
}: EditorShellProps) {
  const { projectsOpen, aiOpen, setOpen } = useEditorPanels(!!activeProject);
  const actions = useProjectActions(activeProject?.id);

  return (
    <div className={`${styles.shell} flex h-dvh flex-col overflow-hidden`}>
      <EditorNavbar
        project={activeProject}
        isSidebarOpen={projectsOpen}
        onToggleSidebar={() => setOpen("projects", !projectsOpen)}
        isAiOpen={aiOpen}
        onToggleAi={() => setOpen("ai", !aiOpen)}
      />
      <div className={styles.layout}>
        {(projectsOpen || aiOpen) && (
          <button
            type="button"
            aria-label="Dismiss sidebar"
            className={`absolute inset-0 z-10 bg-base/70 ${activeProject ? "lg:hidden" : "md:hidden"}`}
            onClick={() => setOpen(projectsOpen ? "projects" : "ai", false)}
          />
        )}
        <ProjectSidebar
          isOpen={projectsOpen}
          onClose={() => setOpen("projects", false)}
          ownedProjects={ownedProjects}
          sharedProjects={sharedProjects}
          activeProjectId={activeProject?.id}
          onNewProject={actions.createProject}
          onRename={actions.renameProject}
          onDelete={actions.deleteProject}
        />
        <main
          className={activeProject ? styles.workspaceMain : "relative z-0 h-full"}
          data-projects-open={projectsOpen}
          data-ai-open={aiOpen}
        >
          {children ?? (
            <div className="grid h-full place-content-center justify-items-center px-6 text-center">
              <h1 className="text-2xl font-semibold tracking-tight">
                Create a project or open an existing one
              </h1>
              <p className="mt-2 text-sm text-copy-secondary">
                Start a new architecture workspace, or choose a project from the sidebar.
              </p>
              <Button className="mt-6" onClick={actions.createProject}>
                <Plus className="size-5" />
                New Project
              </Button>
            </div>
          )}
        </main>
        {activeProject && <AiSidebar isOpen={aiOpen} onClose={() => setOpen("ai", false)} />}
      </div>
      <ProjectDialog {...actions} />
    </div>
  );
}
