import { EditorShell } from "@/components/editor/editor-shell";
import { getCurrentIdentity } from "@/lib/project-access";
import { getEditorProjects } from "@/lib/projects";

export default async function EditorPage() {
  const identity = await getCurrentIdentity();
  const projects = await getEditorProjects(identity);
  return <EditorShell {...projects} />;
}
