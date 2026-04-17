import { NextResponse } from "next/server";
import { z } from "zod";
import { memoryVectorStore } from "@/lib/vector/memoryStore";
import { repoRegistry } from "@/lib/repos/registry";
import { embedTexts } from "@/lib/ai/embeddings";
import { DEFAULT_CHAT_MODEL, getOpenAIClient } from "@/lib/ai/openai";

const bodySchema = z.object({
  repoId: z.string(),
  question: z.string().min(1),
});

export const maxDuration = 60;

export async function POST(request: Request) {
  const json = await request.json().catch(() => null);
  const parsed = bodySchema.safeParse(json);

  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid request body", details: parsed.error.format() },
      { status: 400 },
    );
  }

  const { repoId, question } = parsed.data;
  const repo = repoRegistry.get(repoId);

  if (!repo) {
    return NextResponse.json({ error: "Unknown repo id" }, { status: 404 });
  }

  if (!process.env.OPENAI_API_KEY) {
    return NextResponse.json(
      { error: "OPENAI_API_KEY is not configured" },
      { status: 500 },
    );
  }

  const records = memoryVectorStore.getByRepo(repo.id);
  if (!records.length) {
    return NextResponse.json(
      { error: "This repo has not been indexed yet" },
      { status: 400 },
    );
  }

  try {
    const [queryEmbedding] = await embedTexts([question]);
    const retrieved = memoryVectorStore.similaritySearch(
      repo.id,
      queryEmbedding,
      10,
    );

    const context = retrieved
      .map(
        (r, idx) =>
          `Snippet ${idx + 1} — ${r.filePath} (lines ${r.startLine}-${r.endLine}):\n${r.content}`,
      )
      .join("\n\n---\n\n");

    const systemPrompt = `
You are Code Sage, an AI assistant that explains codebases to developers.
Use only the provided context snippets from the repository plus your general software knowledge.
When referencing files, use their file paths. If you are unsure, say you are unsure.
Answer clearly and concisely.
    `.trim();

    const userPrompt = `
Repository: ${repo.name}

Developer question:
${question}

Context snippets from the codebase:
${context}
    `.trim();

    const openai = getOpenAIClient();
    const completion = await openai.chat.completions.create({
      model: DEFAULT_CHAT_MODEL,
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt },
      ],
      temperature: 0.2,
    });

    const answer = completion.choices[0]?.message?.content ?? "";

    return NextResponse.json({
      answer,
      context: retrieved.map((r) => ({
        filePath: r.filePath,
        startLine: r.startLine,
        endLine: r.endLine,
        score: r.score,
      })),
    });
  } catch (error) {
    console.error("[/api/chat] Error:", error);
    return NextResponse.json(
      { error: "Failed to answer question" },
      { status: 500 },
    );
  }
}

