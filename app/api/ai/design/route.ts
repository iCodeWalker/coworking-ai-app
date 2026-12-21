import { auth } from "@clerk/nextjs/server";
import { tasks } from "@trigger.dev/sdk";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getAccessibleProject, getVerifiedPrimaryEmail } from "@/lib/project-access";
import type { designAgent } from "@/trigger/design-agent";

const designRequestSchema = z.object({
  prompt: z.string().trim().min(1).max(4000).refine((value) => !value.includes("\0")),
  roomId: z.string().trim().min(1).max(128),
  projectId: z.string().trim().min(1).max(128),
});

export async function POST(request: Request) {
  const { isAuthenticated, userId } = await auth();
  if (!isAuthenticated || !userId) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const parsed = designRequestSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return Response.json({ error: "Invalid design request" }, { status: 400 });
  }

  const { prompt, roomId, projectId } = parsed.data;
  const primaryEmail = await getVerifiedPrimaryEmail();
  const project = await getAccessibleProject(projectId, { userId, primaryEmail });
  if (!project) {
    return Response.json({ error: "Project not found" }, { status: 404 });
  }
  if (roomId !== project.id) {
    return Response.json({ error: "Room does not match project" }, { status: 400 });
  }

  try {
    const handle = await tasks.trigger<typeof designAgent>("design-agent", {
      prompt,
      roomId,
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
    return Response.json({ error: "Could not start design task" }, { status: 502 });
  }
}
