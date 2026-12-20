import { notFound } from "next/navigation";
import { EditorShell } from "@/components/editor/editor-shell";
import { getEditorProjects } from "@/lib/projects";

export default async function WorkspacePage({ params }: PageProps<"/editor/[projectId]">) {
  const [{ projectId }, projects] = await Promise.all([params, getEditorProjects()]);
  const project = projects.ownedProjects.find(({ id }) => id === projectId)
    ?? projects.sharedProjects.find(({ id }) => id === projectId);
  if (!project) notFound();

  return (
    <EditorShell {...projects} activeProjectId={project.id}>
      <div className="grid h-full place-items-center px-6">
        <h1 className="max-w-full truncate text-2xl font-semibold">{project.name}</h1>
      </div>
    </EditorShell>
  );
}
