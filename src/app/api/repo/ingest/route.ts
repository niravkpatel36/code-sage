import { NextResponse } from "next/server";
import { z } from "zod";
import { cloneGithubRepo } from "@/lib/repos/github";
import { extractUploadedZip } from "@/lib/repos/upload";
import { indexRepository } from "@/lib/parsing/indexer";
import { repoRegistry } from "@/lib/repos/registry";

const githubSchema = z.object({
  githubUrl: z.string().url().includes("github.com"),
});

export const maxDuration = 60;

export async function POST(request: Request) {
  try {
    const contentType = request.headers.get("content-type") ?? "";
    const aiEnabled = Boolean(process.env.OPENAI_API_KEY);
    const warning = aiEnabled
      ? undefined
      : "Repository imported, but AI features are disabled until OPENAI_API_KEY is configured.";

    if (contentType.startsWith("application/json")) {
      const json = await request.json();
      const parsed = githubSchema.safeParse(json);
      if (!parsed.success) {
        return NextResponse.json(
          { error: "Invalid GitHub URL payload", details: parsed.error.format() },
          { status: 400 },
        );
      }

      const repo = await cloneGithubRepo(parsed.data.githubUrl);
      repoRegistry.add(repo);
      await indexRepository(repo);

      return NextResponse.json({
        repoId: repo.id,
        name: repo.name,
        aiEnabled,
        warning,
      });
    }

    if (contentType.startsWith("multipart/form-data")) {
      const form = await request.formData();
      const file = form.get("file");

      if (!file || !(file instanceof File)) {
        return NextResponse.json(
          { error: "Missing file field in upload" },
          { status: 400 },
        );
      }

      const arrayBuffer = await file.arrayBuffer();
      const buffer = Buffer.from(arrayBuffer);

      const repo = await extractUploadedZip(buffer, file.name);
      repoRegistry.add(repo);
      await indexRepository(repo);

      return NextResponse.json({
        repoId: repo.id,
        name: repo.name,
        aiEnabled,
        warning,
      });
    }

    return NextResponse.json(
      { error: "Unsupported content type" },
      { status: 415 },
    );
  } catch (error) {
    console.error("[/api/repo/ingest] Error:", error);
    return NextResponse.json(
      { error: "Failed to ingest repository" },
      { status: 500 },
    );
  }
}

