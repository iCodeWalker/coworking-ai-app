import type { ReactNode } from "react";
import {
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

interface EditorDialogContentProps {
  title: string;
  description: ReactNode;
  children?: ReactNode;
  actions: ReactNode;
}

export function EditorDialogContent({
  title,
  description,
  children,
  actions,
}: EditorDialogContentProps) {
  return (
    <DialogContent className="border-surface-border bg-elevated text-copy-primary">
      <DialogHeader>
        <DialogTitle>{title}</DialogTitle>
        <DialogDescription className="text-copy-secondary">
          {description}
        </DialogDescription>
      </DialogHeader>
      {children}
      <DialogFooter>{actions}</DialogFooter>
    </DialogContent>
  );
}
