import { FolderOpen, Pencil, Plus, Trash2, Users, X } from "lucide-react";
import Link from "next/link";
import type { EditorProjects, ProjectSummary } from "@/lib/projects";
import { workspacePath } from "@/lib/project-room";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";

interface ProjectSidebarProps extends EditorProjects {
  isOpen: boolean;
  onClose: () => void;
  activeProjectId?: string;
  onNewProject: () => void;
  onRename: (project: ProjectSummary) => void;
  onDelete: (project: ProjectSummary) => void;
}

const groups = [
  { value: "mine", label: "My Projects", icon: FolderOpen, message: "No projects yet" },
  { value: "shared", label: "Shared", icon: Users, message: "No projects shared with you yet" },
];

export function ProjectSidebar({
  isOpen, onClose, ownedProjects, sharedProjects, activeProjectId,
  onNewProject, onRename, onDelete,
}: ProjectSidebarProps) {
  const sharedActive = sharedProjects.some((project) => project.id === activeProjectId);
  return (
    <aside
      id="project-sidebar"
      aria-labelledby="projects-heading"
      inert={!isOpen}
      className={cn(
        "absolute inset-y-3 left-3 z-10 flex w-80 max-w-[calc(100%-1.5rem)] flex-col gap-4 overflow-y-auto rounded-2xl border border-surface-border bg-surface/95 p-4 shadow-xl backdrop-blur-md transition-transform duration-200 motion-reduce:transition-none",
        !isOpen && "-translate-x-[calc(100%+1rem)] shadow-none",
      )}
    >
      <header className="flex items-center justify-between">
        <h2 id="projects-heading" className="text-lg font-semibold">Projects</h2>
        <Button variant="ghost" size="icon" aria-label="Close sidebar" onClick={onClose}>
          <X className="size-5 text-copy-secondary" />
        </Button>
      </header>
      <Tabs defaultValue={sharedActive ? "shared" : "mine"} className="min-h-0 flex-1">
        <TabsList aria-label="Project groups" className="w-full">
          {groups.map(({ value, label }) => (
            <TabsTrigger key={value} value={value}>{label}</TabsTrigger>
          ))}
        </TabsList>
        {groups.map(({ value, icon: Icon, message }) => {
          const items = value === "mine" ? ownedProjects : sharedProjects;
          return (
            <TabsContent key={value} value={value} className="min-h-0 overflow-y-auto">
              {items.length ? (
                <ul className="space-y-1 py-2">
                  {items.map((project) => (
                    <li
                      key={project.id}
                      className={cn(
                        "flex min-h-11 items-center gap-1 rounded-xl px-2",
                        project.id === activeProjectId ? "bg-accent-dim" : "hover:bg-subtle",
                      )}
                    >
                      <Link
                        href={workspacePath(project.id)}
                        aria-current={project.id === activeProjectId ? "page" : undefined}
                        className="flex min-h-11 min-w-0 flex-1 items-center gap-3 text-sm aria-[current=page]:text-brand"
                        title={project.name}
                      >
                        <Icon className="size-4 shrink-0" aria-hidden />
                        <span className="truncate">{project.name}</span>
                      </Link>
                      {value === "mine" && (
                        <>
                          <Button variant="ghost" size="icon-sm" aria-label={`Rename ${project.name}`} onClick={() => onRename(project)}>
                            <Pencil className="size-4" />
                          </Button>
                          <Button variant="ghost" size="icon-sm" aria-label={`Delete ${project.name}`} onClick={() => onDelete(project)}>
                            <Trash2 className="size-4 text-error" />
                          </Button>
                        </>
                      )}
                    </li>
                  ))}
                </ul>
              ) : (
                <div className="grid h-full content-center text-center">
                  <Icon className="mx-auto mb-3 size-8 text-copy-muted" aria-hidden />
                  <p className="text-sm text-copy-secondary">{message}</p>
                </div>
              )}
            </TabsContent>
          );
        })}
      </Tabs>
      <Button className="w-full" onClick={onNewProject}>
        <Plus className="size-5" />
        New Project
      </Button>
    </aside>
  );
}
