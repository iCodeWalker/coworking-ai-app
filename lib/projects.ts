import "server-only";
import { prisma } from "@/lib/prisma";
import { projectAccessFilter, type ProjectIdentity } from "@/lib/project-access";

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

export async function getEditorProjects(identity: ProjectIdentity): Promise<EditorProjects> {
  const projects = await prisma.project.findMany({
    where: projectAccessFilter(identity),
    select: { id: true, name: true, ownerId: true },
    orderBy: { createdAt: "desc" },
  });

  const ownedProjects: ProjectSummary[] = [];
  const sharedProjects: ProjectSummary[] = [];
  for (const { id, name, ownerId } of projects) {
    const list = ownerId === identity.userId ? ownedProjects : sharedProjects;
    list.push({ id, name });
  }
  return { ownedProjects, sharedProjects };
}
