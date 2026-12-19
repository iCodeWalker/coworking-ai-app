"use client";

import { useState, type ReactNode } from "react";
import { EditorNavbar } from "./editor-navbar";
import { ProjectSidebar } from "./project-sidebar";

export function EditorShell({ children }: { children?: ReactNode }) {
  const [isOpen, setIsOpen] = useState(true);

  return (
    <div className="flex h-dvh flex-col">
      <EditorNavbar
        isSidebarOpen={isOpen}
        onToggleSidebar={() => setIsOpen((open) => !open)}
      />
      <div className="relative isolate min-h-0 flex-1 overflow-hidden">
        <ProjectSidebar isOpen={isOpen} onClose={() => setIsOpen(false)} />
        <main className="relative z-0 h-full">{children}</main>
      </div>
    </div>
  );
}
