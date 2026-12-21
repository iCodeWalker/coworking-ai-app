import { get } from "@vercel/blob";
import { prisma } from "@/lib/prisma";
import { authorizeProjectAccess } from "@/lib/project-access";
import { toSpecDownloadFilename } from "@/types/tasks";

type Context = RouteContext<"/api/projects/[projectId]/specs/[specId]/download">;

export async function GET(_request: Request, context: Context) {
  const { projectId, specId } = await context.params;
  const trimmedSpecId = specId.trim();
  if (!trimmedSpecId) {
    return Response.json({ error: "Invalid spec request" }, { status: 400 });
  }

  const project = await authorizeProjectAccess(projectId);
  if (project instanceof Response) return project;

  const spec = await prisma.projectSpec.findUnique({
    where: { id: trimmedSpecId },
    select: { id: true, projectId: true, filePath: true },
  });
  if (!spec || spec.projectId !== project.id) {
    return Response.json({ error: "Spec not found" }, { status: 404 });
  }

  try {
    const blob = await get(spec.filePath, { access: "private", useCache: false });
    if (!blob?.stream) {
      return Response.json({ error: "Spec file not found" }, { status: 404 });
    }

    const filename = toSpecDownloadFilename(project.name, spec.id);
    return new Response(blob.stream, {
      status: 200,
      headers: {
        "Content-Type": "text/markdown; charset=utf-8",
        "Content-Disposition": `attachment; filename="${filename}"`,
        "Cache-Control": "private, no-store",
      },
    });
  } catch {
    return Response.json({ error: "Could not download spec" }, { status: 502 });
  }
}
