import OpenAI from "openai";

let cachedClient: OpenAI | null = null;

export function getOpenAIClient(): OpenAI {
  const key = process.env.OPENAI_API_KEY;
  if (!key) {
    throw new Error(
      "OPENAI_API_KEY is not configured. Set it in the environment to use AI features.",
    );
  }

  if (!cachedClient) {
    cachedClient = new OpenAI({ apiKey: key });
  }

  return cachedClient;
}

export const DEFAULT_EMBEDDING_MODEL = "text-embedding-3-large";
export const DEFAULT_CHAT_MODEL = "gpt-4.1-mini";

