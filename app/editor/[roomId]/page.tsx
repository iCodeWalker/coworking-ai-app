import { AccessDenied } from "@/components/editor/access-denied";
import { EditorShell } from "@/components/editor/editor-shell";
import { WorkspaceCanvas } from "@/components/editor/workspace-canvas";
import { getAccessibleProject, getCurrentIdentity } from "@/lib/project-access";
import { getEditorProjects } from "@/lib/projects";

export default async function WorkspacePage({ params }: PageProps<"/editor/[roomId]">) {
  const [{ roomId }, identity] = await Promise.all([params, getCurrentIdentity()]);
  const project = await getAccessibleProject(roomId, identity);
  if (!project) return <AccessDenied />;

  const projects = await getEditorProjects(identity);
  return (
    <EditorShell {...projects} activeProject={project}>
      <WorkspaceCanvas roomId={project.id} />
    </EditorShell>
  );
}
