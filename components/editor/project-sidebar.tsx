import { FolderOpen, Plus, Users, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";

interface ProjectSidebarProps {
  isOpen: boolean;
  onClose: () => void;
  onNewProject?: () => void;
}

const groups = [
  { value: "mine", label: "My Projects", icon: FolderOpen, message: "No projects yet" },
  { value: "shared", label: "Shared", icon: Users, message: "No projects shared with you yet" },
];

export function ProjectSidebar({ isOpen, onClose, onNewProject }: ProjectSidebarProps) {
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
      <Tabs defaultValue="mine" className="flex-1">
        <TabsList aria-label="Project groups" className="w-full">
          {groups.map(({ value, label }) => (
            <TabsTrigger key={value} value={value}>{label}</TabsTrigger>
          ))}
        </TabsList>
        {groups.map(({ value, icon: Icon, message }) => (
          <TabsContent key={value} value={value} className="content-center py-8 text-center">
            <Icon className="mx-auto mb-3 size-8 text-copy-muted" aria-hidden />
            <p className="text-sm text-copy-secondary">{message}</p>
          </TabsContent>
        ))}
      </Tabs>
      <Button className="w-full" disabled={!onNewProject} onClick={onNewProject}>
        <Plus className="size-5" />
        New Project
      </Button>
    </aside>
  );
}
