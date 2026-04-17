import { NextRequest, NextResponse } from "next/server";
import { repoRegistry } from "@/lib/repos/registry";
import { memoryVectorStore } from "@/lib/vector/memoryStore";
import { DEFAULT_CHAT_MODEL, getOpenAIClient } from "@/lib/ai/openai";

export const maxDuration = 60;

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  const repo = repoRegistry.get(id);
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
      { error: "No embeddings found for this repo" },
      { status: 400 },
    );
  }

  // Use a subset of chunks to build a high-level view.
  const sample = records.slice(0, 40);
  const snippetsText = sample
    .map((r) => `File: ${r.filePath}\nLines ${r.startLine}-${r.endLine}\n${r.content}`)
    .join("\n\n---\n\n");

  const systemPrompt = `
You are Code Sage, an expert software architect.
Given contextual snippets from a code repository, you will produce:
- A concise project overview
- A breakdown of important folders and files
- A list of main entry points and architecture patterns

Be concrete and actionable but keep it under 600 words total.
  `.trim();

  const userPrompt = `
Analyze the following codebase snippets and produce:
1) Project overview
2) Key folders and what they contain
3) Important files and entry points
4) Notable architecture or patterns

Snippets:
${snippetsText}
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

  const summary = completion.choices[0]?.message?.content ?? "";

  return NextResponse.json({
    repoId: repo.id,
    name: repo.name,
    summary,
  });
}

