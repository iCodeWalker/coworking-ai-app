import { auth } from "@clerk/nextjs/server";
import { projectRoomId } from "@/lib/project-room";

export async function projectOwnerId() {
  const { isAuthenticated, userId } = await auth();
  if (!isAuthenticated || !userId) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }
  return userId;
}

export async function projectInput(request: Request, action: "create" | "rename") {
  const invalid = () => Response.json({ error: "Invalid project name" }, { status: 400 });
  const text = await request.text();
  let body: unknown;
  try {
    body = text.trim() ? JSON.parse(text) : {};
  } catch {
    return Response.json({ error: "Invalid JSON" }, { status: 400 });
  }

  if (!body || typeof body !== "object" || Array.isArray(body)) return invalid();
  const rawName = "name" in body ? body.name ?? "" : "";
  if (typeof rawName !== "string" || rawName.includes("\0")) return invalid();
  const name = rawName.trim() || (action === "create" ? "Untitled Project" : "");
  if (!name) return invalid();

  if (action === "create" && "suffix" in body) {
    if (typeof body.suffix !== "string" || !/^[a-f0-9]{12}$/.test(body.suffix)) {
      return Response.json({ error: "Invalid room suffix" }, { status: 400 });
    }
    return { name, id: projectRoomId(name, body.suffix) };
  }
  return { name };
}
