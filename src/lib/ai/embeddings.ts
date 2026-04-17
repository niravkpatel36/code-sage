import { DEFAULT_EMBEDDING_MODEL, getOpenAIClient } from "./openai";

export async function embedTexts(texts: string[]): Promise<number[][]> {
  if (!process.env.OPENAI_API_KEY) {
    throw new Error(
      "OPENAI_API_KEY is not set. Cannot generate embeddings. Please configure it in your environment.",
    );
  }

  const openai = getOpenAIClient();
  const response = await openai.embeddings.create({
    model: DEFAULT_EMBEDDING_MODEL,
    input: texts,
  });

  return response.data.map((item) => item.embedding);
}

