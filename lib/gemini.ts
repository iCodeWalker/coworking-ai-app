import { createGoogleGenerativeAI } from "@ai-sdk/google";

export const GEMINI_MODEL_ID = "gemini-3.5-flash-lite";

export function createGeminiProvider() {
  const apiKey =
    process.env.GOOGLE_GENERATIVE_AI_API_KEY?.trim() ||
    process.env.GOOGLE_AI_API_KEY?.trim() ||
    process.env.GEMINI_API_KEY?.trim();

  if (!apiKey) {
    return null;
  }

  return createGoogleGenerativeAI({ apiKey });
}
