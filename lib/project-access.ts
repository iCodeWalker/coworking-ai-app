import "server-only";
import { auth, currentUser, type User } from "@clerk/nextjs/server";
import type { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";

export interface ProjectIdentity {
  userId: string;
  primaryEmail: string | null;
}

export function verifiedPrimaryEmail(user: User | null) {
  const primary = user?.primaryEmailAddress;
  return primary?.verification?.status === "verified" ? primary.emailAddress.toLowerCase() : null;
}

export async function getVerifiedPrimaryEmail() {
  return verifiedPrimaryEmail(await currentUser());
}

export async function getCurrentIdentity(): Promise<ProjectIdentity> {
  const { userId } = await auth.protect();
  return { userId, primaryEmail: await getVerifiedPrimaryEmail() };
}

export function projectAccessFilter({ userId, primaryEmail }: ProjectIdentity): Prisma.ProjectWhereInput {
  const owner = { ownerId: userId };
  if (!primaryEmail) return owner;

  return {
    OR: [
      owner,
      { collaborators: { some: { email: { in: [primaryEmail], mode: "insensitive" } } } },
    ],
  };
}

export function getAccessibleProject(roomId: string, identity: ProjectIdentity) {
  return prisma.project.findFirst({
    where: { id: roomId, ...projectAccessFilter(identity) },
    select: { id: true, name: true },
  });
}

export async function authorizeProjectAccess(
  projectId: string,
): Promise<{ id: string; name: string } | Response> {
  const { isAuthenticated, userId } = await auth();
  if (!isAuthenticated || !userId) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const trimmedId = projectId.trim();
  if (!trimmedId) {
    return Response.json({ error: "Invalid project ID" }, { status: 400 });
  }

  const primaryEmail = await getVerifiedPrimaryEmail();
  const project = await getAccessibleProject(trimmedId, { userId, primaryEmail });
  if (project) {
    return project;
  }

  const exists = await prisma.project.findUnique({
    where: { id: trimmedId },
    select: { id: true },
  });
  return exists
    ? Response.json({ error: "Forbidden" }, { status: 403 })
    : Response.json({ error: "Project not found" }, { status: 404 });
}
