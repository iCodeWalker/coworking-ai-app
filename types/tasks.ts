import { z } from "zod";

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
