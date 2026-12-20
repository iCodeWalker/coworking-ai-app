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
