import { prisma } from "@/lib/prisma";
import { authorizeProjectAccess } from "@/lib/project-access";
import { toSpecDownloadFilename, type ProjectSpecSummary } from "@/types/tasks";

type Context = RouteContext<"/api/projects/[projectId]/specs">;

export async function GET(_request: Request, context: Context) {
  const { projectId } = await context.params;
  const project = await authorizeProjectAccess(projectId);
  if (project instanceof Response) return project;

  const rows = await prisma.projectSpec.findMany({
    where: { projectId: project.id },
    orderBy: { createdAt: "desc" },
    select: { id: true, createdAt: true },
  });

  const specs: ProjectSpecSummary[] = rows.map((row) => ({
    id: row.id,
    filename: toSpecDownloadFilename(project.name, row.id),
    createdAt: row.createdAt.toISOString(),
  }));

  return Response.json({ specs }, { headers: { "Cache-Control": "private, no-store" } });
}
