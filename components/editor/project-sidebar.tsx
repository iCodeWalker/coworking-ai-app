import { FolderOpen, Pencil, Plus, Trash2, Users, X } from "lucide-react";
import Link from "next/link";
import type { EditorProjects, ProjectSummary } from "@/lib/projects";
import { workspacePath } from "@/lib/project-room";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";
import styles from "./editor.module.css";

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
      className={cn(styles.panel, styles.projects)}
    >
      <header className="flex h-12 shrink-0 items-center justify-between border-b border-surface-border pr-3 pl-4">
        <h2 id="projects-heading" className="text-sm font-medium">Projects</h2>
        <Button variant="ghost" size="icon-sm" aria-label="Close sidebar" onClick={onClose}>
          <X className="size-4" />
        </Button>
      </header>
      <Tabs defaultValue={sharedActive ? "shared" : "mine"} className="min-h-0 flex-1 gap-4 p-3">
        <TabsList aria-label="Project groups" className="w-full shrink-0 bg-subtle group-data-[orientation=horizontal]/tabs:h-8">
          {groups.map(({ value, label }) => (
            <TabsTrigger key={value} value={value}>{label}</TabsTrigger>
          ))}
        </TabsList>
        {groups.map(({ value, icon: Icon, message }) => {
          const items = value === "mine" ? ownedProjects : sharedProjects;
          return (
            <TabsContent key={value} value={value} className="min-h-0 overflow-y-auto">
              {items.length ? (
                <ul className="space-y-1">
                  {items.map((project) => (
                    <li
                      key={project.id}
                      className={cn(
                        styles.projectRow,
                        "flex min-h-10 items-center gap-1 rounded-2xl border pr-1 pl-2",
                        project.id === activeProjectId
                          ? "border-surface-border-subtle bg-accent-dim"
                          : "border-surface hover:bg-subtle",
                      )}
                    >
                      <Link
                        href={workspacePath(project.id)}
                        aria-current={project.id === activeProjectId ? "page" : undefined}
                        className="group flex min-h-10 min-w-0 flex-1 items-center gap-2 rounded-xl text-sm outline-offset-[-2px] focus-visible:outline-brand"
                        title={project.name}
                      >
                        <span
                          className="size-1.5 shrink-0 rounded-full bg-copy-faint group-aria-[current=page]:bg-brand"
                          aria-hidden
                        />
                        <span className="truncate">{project.name}</span>
                      </Link>
                      {value === "mine" && (
                        <div className={cn(styles.projectActions, "flex transition-opacity motion-reduce:transition-none")}>
                          <Button variant="ghost" size="icon-sm" aria-label={`Rename ${project.name}`} onClick={() => onRename(project)}>
                            <Pencil className="size-4" />
                          </Button>
                          <Button variant="ghost" size="icon-sm" aria-label={`Delete ${project.name}`} onClick={() => onDelete(project)}>
                            <Trash2 className="size-4 text-error" />
                          </Button>
                        </div>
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
      <footer className="shrink-0 border-t border-surface-border p-3">
        <Button className="h-8 w-full" onClick={onNewProject}>
          <Plus className="size-4" />
          New Project
        </Button>
      </footer>
    </aside>
  );
}
