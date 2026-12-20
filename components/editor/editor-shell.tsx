"use client";

import { useState, type ReactNode } from "react";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ProjectDialog } from "./project-dialog";
import { useProjectDialogs } from "./use-project-dialogs";
import { EditorNavbar } from "./editor-navbar";
import { ProjectSidebar } from "./project-sidebar";

export function EditorShell({ children }: { children?: ReactNode }) {
  const [isOpen, setIsOpen] = useState(true);
  const dialogs = useProjectDialogs();
  const createProject = () => dialogs.open({ type: "create" });

  return (
    <div className="flex h-dvh flex-col">
      <EditorNavbar
        isSidebarOpen={isOpen}
        onToggleSidebar={() => setIsOpen((open) => !open)}
      />
      <div className="relative isolate min-h-0 flex-1 overflow-hidden">
        {isOpen && (
          <button
            type="button"
            aria-label="Dismiss projects"
            className="absolute inset-0 z-10 bg-base/70 md:hidden"
            onClick={() => setIsOpen(false)}
          />
        )}
        <ProjectSidebar
          isOpen={isOpen}
          onClose={() => setIsOpen(false)}
          projects={dialogs.projects}
          onNewProject={createProject}
          onRename={(project) => dialogs.open({ type: "rename", project })}
          onDelete={(project) => dialogs.open({ type: "delete", project })}
        />
        <main className="relative z-0 h-full">
          {children ?? (
            <div className="grid h-full place-content-center justify-items-center px-6 text-center">
              <h1 className="text-2xl font-semibold tracking-tight">
                Create a project or open an exisiting one
              </h1>
              <p className="mt-2 text-sm text-copy-secondary">
                Start a new architecture workspace, or choose a project from the sidebar.
              </p>
              <Button className="mt-6" onClick={createProject}>
                <Plus className="size-5" />
                New Project
              </Button>
            </div>
          )}
        </main>
      </div>
      <ProjectDialog {...dialogs} />
    </div>
  );
}
