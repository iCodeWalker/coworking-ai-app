import { Workflow } from "lucide-react";
import { AccessDenied } from "@/components/editor/access-denied";
import { EditorShell } from "@/components/editor/editor-shell";
import { getAccessibleProject, getCurrentIdentity } from "@/lib/project-access";
import { getEditorProjects } from "@/lib/projects";

export default async function WorkspacePage({ params }: PageProps<"/editor/[roomId]">) {
  const [{ roomId }, identity] = await Promise.all([params, getCurrentIdentity()]);
  const project = await getAccessibleProject(roomId, identity);
  if (!project) return <AccessDenied />;

  const projects = await getEditorProjects(identity);
  return (
    <EditorShell {...projects} activeProject={project}>
      <section
        aria-labelledby="canvas-heading"
        className="relative grid h-full place-content-center justify-items-center bg-base px-6 text-center"
      >
        <div className="absolute inset-0 bg-[radial-gradient(var(--border-default)_1px,transparent_1px)] bg-size-[24px_24px] opacity-60" aria-hidden />
        <div className="relative grid max-w-xs justify-items-center">
          <div className="grid size-14 place-items-center rounded-2xl border border-brand/20 bg-accent-dim">
            <Workflow className="size-8 text-brand" aria-hidden />
          </div>
          <h2 id="canvas-heading" className="mt-4 text-lg font-semibold">Design canvas</h2>
          <p className="mt-1 text-sm text-copy-secondary">Your architecture diagram will appear here.</p>
        </div>
      </section>
    </EditorShell>
  );
}
