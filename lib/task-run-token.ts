import "server-only";
import { auth } from "@clerk/nextjs/server";
import { auth as triggerAuth } from "@trigger.dev/sdk";
import { z } from "zod";
import { prisma } from "@/lib/prisma";

const tokenRequestSchema = z.object({
  runId: z.string().trim().min(1).max(128),
});

export async function mintOwnedRunToken(request: Request, expirationTime?: string) {
  const { isAuthenticated, userId } = await auth();
  if (!isAuthenticated || !userId) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const parsed = tokenRequestSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return Response.json({ error: "Invalid run ID" }, { status: 400 });
  }

  const taskRun = await prisma.taskRun.findUnique({
    where: { runId: parsed.data.runId },
    select: { userId: true },
  });
  if (!taskRun) {
    return Response.json({ error: "Task run not found" }, { status: 404 });
  }
  if (taskRun.userId !== userId) {
    return Response.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const token = await triggerAuth.createPublicToken({
      scopes: {
        read: {
          runs: [parsed.data.runId],
        },
      },
      ...(expirationTime ? { expirationTime } : {}),
    });

    return Response.json({ token }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return Response.json({ error: "Could not create task token" }, { status: 502 });
  }
}
