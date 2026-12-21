import { Liveblocks, LiveblocksError } from "@liveblocks/node";
import { AbortTaskRunError, logger, metadata, schemaTask } from "@trigger.dev/sdk";
import { generateText } from "ai";
import { GEMINI_MODEL_ID, createGeminiProvider } from "@/lib/gemini";
import { MissingBlobTokenError, saveProjectSpec } from "@/lib/project-specs";
import { DEFAULT_NODE_COLOR } from "@/types/canvas";
import {
  AI_STATUS_FEED_ID,
  generateSpecPayloadSchema,
  type GenerateSpecPayload,
} from "@/types/tasks";

type SpecStatusStep = "start" | "processing" | "complete" | "error";

const AI_AGENT_USER_ID = "collab-ai-agent";
const AI_USER_INFO = {
  name: "Collab AI",
  avatar: "",
  color: "var(--accent-ai-text)",
};

function getOptionalLiveblocksClient(): Liveblocks | null {
  const secret = process.env.LIVEBLOCKS_SECRET_KEY?.trim();
  return secret ? new Liveblocks({ secret }) : null;
}

async function ensureStatusFeed(liveblocks: Liveblocks, roomId: string) {
  try {
    const { data: feeds } = await liveblocks.getFeeds({ roomId });
    if (!feeds.some((feed) => feed.feedId === AI_STATUS_FEED_ID)) {
      await liveblocks.createFeed({ roomId, feedId: AI_STATUS_FEED_ID }).catch((error) => {
        if (!(error instanceof LiveblocksError && error.status === 409)) throw error;
      });
    }
  } catch (error) {
    logger.warn("Failed to ensure AI status feed", {
      roomId,
      error: error instanceof Error ? error.message : String(error),
    });
  }
}

async function setSpecPresence(liveblocks: Liveblocks | null, roomId: string, thinking: boolean) {
  if (!liveblocks) return;
  try {
    await liveblocks.setPresence(roomId, {
      userId: AI_AGENT_USER_ID,
      userInfo: AI_USER_INFO,
      data: {
        cursor: null,
        thinking,
      },
      ttl: thinking ? 60 : 2,
    });
  } catch (error) {
    logger.warn("Failed to update AI spec presence", {
      roomId,
      error: error instanceof Error ? error.message : String(error),
    });
  }
}

async function updateSpecStatus(
  liveblocks: Liveblocks | null,
  roomId: string,
  runId: string,
  step: SpecStatusStep,
  progress: number,
  message: string,
) {
  const timestamp = new Date().toISOString();

  metadata
    .set("task", "spec")
    .set("status", step)
    .set("progress", progress)
    .set("message", message)
    .set("updatedAt", timestamp);

  if (!liveblocks) return;

  try {
    await liveblocks.createFeedMessage({
      roomId,
      feedId: AI_STATUS_FEED_ID,
      data: {
        text: message,
        status: step,
        task: "spec",
        runId,
      },
    });
  } catch (error) {
    logger.warn("Failed to publish AI spec status update", {
      roomId,
      step,
      error: error instanceof Error ? error.message : String(error),
    });
  }
}

function stripOuterMarkdownFence(content: string): string {
  const trimmed = content.trim();
  const match = trimmed.match(/^```(?:markdown|md)?\r?\n([\s\S]*?)\r?\n```$/i);
  return match ? match[1].trim() : trimmed;
}

function buildSpecPrompt({
  projectId,
  roomId,
  nodes,
  edges,
  chatHistory,
}: GenerateSpecPayload): string {
  const architecture = {
    projectId,
    roomId,
    nodes: nodes.map((node) => ({
      id: node.id,
      label: node.data.label || "Unlabeled Component",
      shape: node.data.shape ?? "rectangle",
      color: node.data.color ?? DEFAULT_NODE_COLOR,
      x: Math.round(node.position.x),
      y: Math.round(node.position.y),
    })),
    edges: edges.map((edge) => ({
      id: edge.id,
      source: edge.source,
      target: edge.target,
      sourceHandle: edge.sourceHandle ?? null,
      targetHandle: edge.targetHandle ?? null,
      label: edge.data?.label?.trim() || "",
    })),
    chatHistory: chatHistory.map((entry) => ({
      sender: entry.sender ?? (entry.role === "assistant" ? "Collab AI" : "User"),
      role: entry.role,
      content: entry.content,
      timestamp: entry.timestamp ?? null,
    })),
  };

  return [
    "Generate a clear, comprehensive technical specification in Markdown for the system below.",
    "Include sections where relevant: Overview, Architecture Components, Data & Request Flows, Storage & Integrations, Non-Functional Requirements (scalability, reliability, security), and Open Questions / Next Steps.",
    "Base the specification strictly on the provided architecture graph and conversation history.",
    "Return plain Markdown only without wrapping the entire document in a code fence.",
    "",
    "Workspace Context (JSON):",
    JSON.stringify(architecture, null, 2),
  ].join("\n");
}

export const generateSpec = schemaTask({
  id: "generate-spec",
  schema: generateSpecPayloadSchema,
  retry: {
    maxAttempts: 3,
    minTimeoutInMs: 1000,
    maxTimeoutInMs: 10000,
    factor: 2,
  },
  run: async (payload, { ctx }) => {
    const google = createGeminiProvider();
    if (!google) {
      throw new AbortTaskRunError("Gemini API key is not configured");
    }

    const liveblocks = getOptionalLiveblocksClient();
    const runId = ctx.run.id;
    const { projectId, roomId, nodes, edges, chatHistory } = payload;

    logger.info("Starting spec generation", {
      projectId,
      roomId,
      runId,
      nodeCount: nodes.length,
      edgeCount: edges.length,
      messageCount: chatHistory.length,
    });

    try {
      if (liveblocks) {
        await ensureStatusFeed(liveblocks, roomId);
      }
      await setSpecPresence(liveblocks, roomId, true);
      await updateSpecStatus(
        liveblocks,
        roomId,
        runId,
        "start",
        10,
        "Starting technical specification generation...",
      );

      await updateSpecStatus(
        liveblocks,
        roomId,
        runId,
        "processing",
        40,
        "Analyzing canvas architecture and conversation context...",
      );

      const result = await generateText({
        model: google(GEMINI_MODEL_ID),
        system: [
          "You are Collab AI, a principal systems architect.",
          "Write crisp, practical, well-structured Markdown technical specifications.",
          "Output plain Markdown only.",
        ].join(" "),
        prompt: buildSpecPrompt(payload),
      });

      const markdown = stripOuterMarkdownFence(result.text);
      if (!markdown) {
        throw new Error("Gemini returned an empty technical specification");
      }

      await updateSpecStatus(
        liveblocks,
        roomId,
        runId,
        "processing",
        80,
        "Saving generated specification...",
      );

      let savedSpec;
      try {
        savedSpec = await saveProjectSpec(projectId, markdown);
      } catch (error) {
        if (error instanceof MissingBlobTokenError) {
          throw new AbortTaskRunError(error.message);
        }
        throw error;
      }

      metadata.set("specId", savedSpec.id);

      await updateSpecStatus(
        liveblocks,
        roomId,
        runId,
        "complete",
        100,
        "Technical specification generated.",
      );

      logger.info("Spec generation completed", {
        projectId,
        roomId,
        runId,
        specId: savedSpec.id,
        length: markdown.length,
      });

      return markdown;
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Unexpected spec generation failure";
      logger.error("Spec generation failed", {
        projectId,
        roomId,
        runId,
        error: message,
      });
      await updateSpecStatus(
        liveblocks,
        roomId,
        runId,
        "error",
        0,
        `Spec generation failed: ${message}`,
      );
      throw error;
    } finally {
      await setSpecPresence(liveblocks, roomId, false);
    }
  },
});
