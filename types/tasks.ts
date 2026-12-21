import { z } from "zod";
import { canvasEdgeSchema, canvasNodeSchema } from "@/lib/canvas-snapshot";

export const AI_STATUS_FEED_ID = "ai-status-feed";
export const AI_CHAT_FEED_ID = "ai-chat";
export const ROOM_CHAT_FEED_ID = "room-chat";

export const AI_TASK_KINDS = ["design", "spec"] as const;
export const AI_TASK_STATUSES = ["start", "processing", "complete", "error"] as const;
export const AI_CHAT_ROLES = ["user", "assistant"] as const;

export const aiStatusFeedPayloadSchema = z.object({
  text: z.string().trim().min(1).optional(),
  status: z.enum(AI_TASK_STATUSES).optional(),
  task: z.enum(AI_TASK_KINDS).optional(),
  runId: z.string().min(1).optional(),
});

export type AiStatusFeedPayload = z.infer<typeof aiStatusFeedPayloadSchema>;

export function parseAiStatusFeedMessage(data: unknown): AiStatusFeedPayload | null {
  const parsed = aiStatusFeedPayloadSchema.safeParse(data);
  return parsed.success ? parsed.data : null;
}

export const aiChatFeedPayloadSchema = z.object({
  sender: z.string().trim().min(1),
  senderId: z.string().trim().min(1).optional(),
  role: z.enum(AI_CHAT_ROLES),
  content: z.string().trim().min(1),
  timestamp: z.union([z.string().trim().min(1), z.number().finite()]),
});

export type AiChatFeedPayload = z.infer<typeof aiChatFeedPayloadSchema>;

export function parseAiChatFeedMessage(data: unknown): AiChatFeedPayload | null {
  const parsed = aiChatFeedPayloadSchema.safeParse(data);
  return parsed.success ? parsed.data : null;
}

export const roomChatFeedPayloadSchema = aiChatFeedPayloadSchema;
export type RoomChatFeedPayload = AiChatFeedPayload;
export const parseRoomChatFeedMessage = parseAiChatFeedMessage;

const safeIdSchema = z.string().trim().min(1).max(128).refine((value) => !value.includes("\0"));

export const specChatMessageSchema = z.object({
  sender: z.string().trim().min(1).optional(),
  senderId: z.string().trim().min(1).optional(),
  role: z.enum(AI_CHAT_ROLES),
  content: z.string().trim().min(1).max(8000),
  timestamp: z.union([z.string().trim().min(1), z.number().finite()]).optional(),
});

export type SpecChatMessage = z.infer<typeof specChatMessageSchema>;

export const specRequestSchema = z.object({
  roomId: safeIdSchema,
  chatHistory: z.array(specChatMessageSchema).max(200),
  nodes: z.array(canvasNodeSchema),
  edges: z.array(canvasEdgeSchema),
});

export const generateSpecPayloadSchema = specRequestSchema.extend({
  projectId: safeIdSchema,
});

export type GenerateSpecPayload = z.infer<typeof generateSpecPayloadSchema>;

export interface ProjectSpecSummary {
  id: string;
  filename: string;
  createdAt: string;
}

export function toSpecDownloadFilename(projectName: string, specId: string): string {
  const slug = projectName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 64);
  return `${slug || "project"}-spec-${specId.slice(0, 6)}.md`;
}

export function getSpecDownloadUrl(projectId: string, specId: string): string {
  return `/api/projects/${encodeURIComponent(projectId)}/specs/${encodeURIComponent(specId)}/download`;
}
