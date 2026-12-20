import { enrichCollaborators, readCollaboratorEmail } from "@/lib/collaborators";
import { prisma } from "@/lib/prisma";
import { getVerifiedPrimaryEmail, projectAccessFilter } from "@/lib/project-access";
import { projectOwnerId } from "@/lib/project-api";

type Context = RouteContext<"/api/projects/[projectId]/collaborators">;

const selection = {
  ownerId: true,
  collaborators: { select: { email: true }, orderBy: { createdAt: "asc" } },
} as const;

function forbidden() {
  return Response.json({ error: "You do not have permission to do that." }, { status: 403 });
}

export async function GET(_request: Request, { params }: Context) {
  const userId = await projectOwnerId();
  if (userId instanceof Response) return userId;

  const { projectId } = await params;
  const primaryEmail = await getVerifiedPrimaryEmail();
  const project = await prisma.project.findFirst({
    where: { id: projectId, ...projectAccessFilter({ userId, primaryEmail }) },
    select: selection,
  });
  if (!project) return forbidden();

  return Response.json({
    isOwner: project.ownerId === userId,
    collaborators: await enrichCollaborators(project.collaborators),
  });
}

async function changeAccess(request: Request, { params }: Context, action: "invite" | "remove") {
  const ownerId = await projectOwnerId();
  if (ownerId instanceof Response) return ownerId;

  const email = await readCollaboratorEmail(request);
  if (!email) return Response.json({ error: "Enter a valid email address." }, { status: 400 });

  const { projectId } = await params;
  const where = { id: projectId, ownerId };
  if (action === "invite") {
    const project = await prisma.project.findUnique({
      where,
      select: { collaborators: { where: { email: { in: [email], mode: "insensitive" } }, select: { email: true } } },
    });
    if (!project) return forbidden();
    if (project.collaborators.length || email === await getVerifiedPrimaryEmail()) {
      return Response.json({ error: "This person already has access." }, { status: 409 });
    }
  }

  try {
    const project = await prisma.project.update({
      where,
      data: {
        collaborators: action === "invite"
          ? { create: { email } }
          : { deleteMany: { email: { in: [email], mode: "insensitive" } } },
      },
      select: selection,
    });
    return Response.json({
      isOwner: true,
      collaborators: await enrichCollaborators(project.collaborators),
    }, { status: action === "invite" ? 201 : 200 });
  } catch (error) {
    if (error instanceof Error && "code" in error) {
      if (error.code === "P2025") return forbidden();
      if (error.code === "P2002") {
        return Response.json({ error: "This person already has access." }, { status: 409 });
      }
    }
    throw error;
  }
}

export function POST(request: Request, context: Context) {
  return changeAccess(request, context, "invite");
}

export function DELETE(request: Request, context: Context) {
  return changeAccess(request, context, "remove");
}
