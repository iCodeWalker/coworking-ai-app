import { prisma } from "@/lib/prisma";
import { projectInput, projectOwnerId } from "@/lib/project-api";
import { getOwnedProjects } from "@/lib/projects";

export async function GET() {
  const ownerId = await projectOwnerId();
  if (ownerId instanceof Response) return ownerId;

  const projects = await getOwnedProjects(ownerId);
  return Response.json({ projects });
}

export async function POST(request: Request) {
  const ownerId = await projectOwnerId();
  if (ownerId instanceof Response) return ownerId;

  const input = await projectInput(request, "create");
  if (input instanceof Response) return input;

  try {
    const project = await prisma.project.create({ data: { ownerId, ...input } });
    return Response.json({ project }, { status: 201 });
  } catch (error) {
    if (error instanceof Error && "code" in error && error.code === "P2002") {
      return Response.json({ error: "Room ID already exists" }, { status: 409 });
    }
    throw error;
  }
}
