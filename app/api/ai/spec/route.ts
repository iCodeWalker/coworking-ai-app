import { auth } from "@clerk/nextjs/server";
import { tasks } from "@trigger.dev/sdk";
import { prisma } from "@/lib/prisma";
import { getAccessibleProject, getVerifiedPrimaryEmail } from "@/lib/project-access";
import type { generateSpec } from "@/trigger/generate-spec";
import { specRequestSchema } from "@/types/tasks";

export async function POST(request: Request) {
  const { isAuthenticated, userId } = await auth();
  if (!isAuthenticated || !userId) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const parsed = specRequestSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return Response.json({ error: "Invalid spec generation request" }, { status: 400 });
  }

  const { roomId, chatHistory, nodes, edges } = parsed.data;
  const primaryEmail = await getVerifiedPrimaryEmail();
  const project = await getAccessibleProject(roomId, { userId, primaryEmail });
  if (!project) {
    return Response.json({ error: "Project not found" }, { status: 404 });
  }

  try {
    const handle = await tasks.trigger<typeof generateSpec>("generate-spec", {
      projectId: project.id,
      roomId: project.id,
      chatHistory,
      nodes,
      edges,
    });

    await prisma.taskRun.create({
      data: {
        runId: handle.id,
        projectId: project.id,
        userId,
      },
    });

    return Response.json({ runId: handle.id }, { status: 201 });
  } catch {
    return Response.json({ error: "Could not start spec generation task" }, { status: 502 });
  }
}
