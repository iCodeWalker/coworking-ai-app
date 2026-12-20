import { auth } from "@clerk/nextjs/server";
import { get, put } from "@vercel/blob";
import { canvasSnapshotSchema } from "@/lib/canvas-snapshot";
import { prisma } from "@/lib/prisma";
import { getVerifiedPrimaryEmail, projectAccessFilter } from "@/lib/project-access";

type Context = RouteContext<"/api/projects/[projectId]/canvas">;

async function authorize({ params }: Context) {
  const { userId } = await auth();
  if (!userId) return Response.json({ error: "Unauthorized" }, { status: 401 });

  const { projectId } = await params;
  const where = {
    id: projectId,
    ...projectAccessFilter({ userId, primaryEmail: await getVerifiedPrimaryEmail() }),
  };
  const project = await prisma.project.findFirst({
    where,
    select: { canvasJsonPath: true },
  });
  if (!project) return Response.json({ error: "Project not found" }, { status: 404 });
  return { where, url: project.canvasJsonPath };
}

export async function GET(_request: Request, context: Context) {
  const project = await authorize(context);
  if (project instanceof Response) return project;
  if (!project.url) return new Response(null, { status: 204 });

  try {
    const blob = await get(project.url, { access: "private", useCache: false });
    if (!blob?.stream) throw new Error("Missing snapshot");
    const snapshot = canvasSnapshotSchema.parse(await new Response(blob.stream).json());
    return Response.json(snapshot, { headers: { "Cache-Control": "private, no-store" } });
  } catch {
    return Response.json({ error: "Could not load canvas" }, { status: 502 });
  }
}

export async function PUT(request: Request, context: Context) {
  const project = await authorize(context);
  if (project instanceof Response) return project;
  const snapshot = canvasSnapshotSchema.safeParse(await request.json().catch(() => null));
  if (!snapshot.success) return Response.json({ error: "Invalid canvas" }, { status: 400 });

  try {
    const blob = await put(`canvas/${project.where.id}.json`, JSON.stringify(snapshot.data), {
      access: "private",
      allowOverwrite: true,
      addRandomSuffix: false,
      contentType: "application/json",
    });
    const result = await prisma.project.updateMany({
      where: project.where,
      data: { canvasJsonPath: blob.url },
    });
    if (!result.count) return Response.json({ error: "Project not found" }, { status: 404 });
    return new Response(null, { status: 204 });
  } catch {
    return Response.json({ error: "Could not save canvas" }, { status: 502 });
  }
}
