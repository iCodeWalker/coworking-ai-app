import { del, put } from "@vercel/blob";
import { randomUUID } from "node:crypto";
import { prisma } from "@/lib/prisma";

export class MissingBlobTokenError extends Error {
  constructor() {
    super("BLOB_READ_WRITE_TOKEN is not configured");
    this.name = "MissingBlobTokenError";
  }
}

export async function saveProjectSpec(projectId: string, markdown: string) {
  if (!process.env.BLOB_READ_WRITE_TOKEN?.trim()) {
    throw new MissingBlobTokenError();
  }

  const specId = randomUUID();
  const pathname = `specs/${projectId}/${specId}.md`;
  const blob = await put(pathname, markdown, {
    access: "private",
    allowOverwrite: false,
    addRandomSuffix: false,
    contentType: "text/markdown; charset=utf-8",
  });

  try {
    return await prisma.projectSpec.create({
      data: {
        id: specId,
        projectId,
        filePath: blob.url,
      },
      select: {
        id: true,
        projectId: true,
        filePath: true,
        createdAt: true,
      },
    });
  } catch (error) {
    await del(blob.url).catch(() => {});
    throw error;
  }
}
