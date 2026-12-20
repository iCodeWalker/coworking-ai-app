import { auth, currentUser } from "@clerk/nextjs/server";
import { getCursorColor } from "@/lib/cursor-color";
import { getLiveblocks } from "@/lib/liveblocks";
import { getAccessibleProject, verifiedPrimaryEmail } from "@/lib/project-access";

export async function POST(request: Request) {
  const { isAuthenticated, userId } = await auth();
  if (!isAuthenticated || !userId) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const input: unknown = await request.json().catch(() => null);
  const room = input && typeof input === "object" && "room" in input ? input.room : null;
  if (typeof room !== "string" || room.length > 128 || !/^[\p{L}\p{N}_-]+$/u.test(room)) {
    return Response.json({ error: "Invalid room ID" }, { status: 400 });
  }

  const user = await currentUser();
  if (!user || user.id !== userId) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }
  const project = await getAccessibleProject(room, {
    userId,
    primaryEmail: verifiedPrimaryEmail(user),
  });
  if (!project) {
    return Response.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const liveblocks = getLiveblocks();
    if (!liveblocks) {
      return Response.json({ error: "Liveblocks is not configured" }, { status: 503 });
    }

    await liveblocks.getOrCreateRoom(project.id, { defaultAccesses: [] });
    const session = liveblocks.prepareSession(userId, {
      userInfo: {
        name: user.fullName?.trim() || user.username || "Collaborator",
        avatar: user.imageUrl,
        color: getCursorColor(userId),
      },
    });
    session.allow(project.id, ["*:write"]);
    const { body, status } = await session.authorize();
    if (status !== 200) {
      return Response.json({ error: "Liveblocks authorization failed" }, { status });
    }
    return new Response(body, {
      status,
      headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
    });
  } catch {
    return Response.json({ error: "Could not start a Liveblocks session" }, { status: 502 });
  }
}
