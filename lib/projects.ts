import "server-only";
import { auth, currentUser } from "@clerk/nextjs/server";
import { prisma } from "@/lib/prisma";

export interface ProjectSummary {
  id: string;
  name: string;
}

export interface EditorProjects {
  ownedProjects: ProjectSummary[];
  sharedProjects: ProjectSummary[];
}

export function getOwnedProjects(ownerId: string) {
  return prisma.project.findMany({
    where: { ownerId },
    orderBy: { createdAt: "desc" },
  });
}

async function getSharedProjects(userId: string) {
  const user = await currentUser();
  const emails = user?.emailAddresses
    .filter((address) => address.verification?.status === "verified")
    .map((address) => address.emailAddress);
  if (!emails?.length) return [];

  return prisma.project.findMany({
    where: {
      ownerId: { not: userId },
      collaborators: {
        some: { email: { in: emails, mode: "insensitive" } },
      },
    },
    select: { id: true, name: true },
    orderBy: { createdAt: "desc" },
  });
}

export async function getEditorProjects(): Promise<EditorProjects> {
  const { userId } = await auth.protect();
  const [owned, sharedProjects] = await Promise.all([
    getOwnedProjects(userId),
    getSharedProjects(userId),
  ]);
  return {
    ownedProjects: owned.map(({ id, name }) => ({ id, name })),
    sharedProjects,
  };
}
