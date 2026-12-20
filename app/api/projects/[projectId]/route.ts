import { prisma } from "@/lib/prisma";
import { projectInput, projectOwnerId } from "@/lib/project-api";

type ProjectContext = RouteContext<"/api/projects/[projectId]">;

async function mutationError(id: string) {
  const exists = await prisma.project.findUnique({ where: { id }, select: { id: true } });
  return exists
    ? Response.json({ error: "Forbidden" }, { status: 403 })
    : Response.json({ error: "Project not found" }, { status: 404 });
}

export async function PATCH(request: Request, context: ProjectContext) {
  const ownerId = await projectOwnerId();
  if (ownerId instanceof Response) return ownerId;

  const input = await projectInput(request, "rename");
  if (input instanceof Response) return input;

  const { projectId: id } = await context.params;
  const [project] = await prisma.project.updateManyAndReturn({
    where: { id, ownerId },
    data: { name: input.name },
  });
  if (!project) return mutationError(id);
  return Response.json({ project });
}

export async function DELETE(_request: Request, context: ProjectContext) {
  const ownerId = await projectOwnerId();
  if (ownerId instanceof Response) return ownerId;

  const { projectId: id } = await context.params;
  const { count } = await prisma.project.deleteMany({ where: { id, ownerId } });
  if (!count) return mutationError(id);
  return new Response(null, { status: 204 });
}
