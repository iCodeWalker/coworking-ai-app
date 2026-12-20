import { ArrowLeft, LockKeyhole } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";

export function AccessDenied() {
  return (
    <main className="grid min-h-dvh place-content-center justify-items-center bg-base px-6 text-center">
      <div className="grid size-14 place-items-center rounded-2xl border border-surface-border bg-surface">
        <LockKeyhole className="size-8 text-copy-secondary" aria-hidden />
      </div>
      <h1 className="mt-5 text-2xl font-semibold tracking-tight">Access denied</h1>
      <p className="mt-2 max-w-sm text-sm leading-relaxed text-copy-secondary">
        This project is unavailable or you don’t have permission to open it.
      </p>
      <Button asChild className="mt-6">
        <Link href="/editor">
          <ArrowLeft className="size-5" aria-hidden />
          Back to projects
        </Link>
      </Button>
    </main>
  );
}
