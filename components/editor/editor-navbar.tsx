import { UserButton } from "@clerk/nextjs";
import { PanelLeftClose, PanelLeftOpen } from "lucide-react";
import { Button } from "@/components/ui/button";

interface EditorNavbarProps {
  isSidebarOpen: boolean;
  onToggleSidebar: () => void;
}

export function EditorNavbar({ isSidebarOpen, onToggleSidebar }: EditorNavbarProps) {
  const ToggleIcon = isSidebarOpen ? PanelLeftClose : PanelLeftOpen;

  return (
    <nav
      aria-label="Editor"
      className="grid h-14 shrink-0 grid-cols-3 items-center border-b border-surface-border bg-surface px-3"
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
      <div className="justify-self-center" />
      <div className="flex justify-self-end">
        <UserButton />
      </div>
    </nav>
  );
}
