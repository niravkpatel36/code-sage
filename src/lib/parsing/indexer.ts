import fs from "node:fs";
import path from "node:path";
import { v4 as uuidv4 } from "uuid";
import { embedTexts } from "../ai/embeddings";
import { memoryVectorStore } from "../vector/memoryStore";
import type { EmbeddingRecord, FileChunk, RepoMetadata } from "../types";

const IGNORE_DIRS = new Set(["node_modules", ".git", "dist", "build", ".next"]);

function walkFiles(root: string): string[] {
  const result: string[] = [];

  function walk(dir: string) {
    const entries = fs.readdirSync(dir, { withFileTypes: true });
    for (const entry of entries) {
      if (entry.name.startsWith(".")) continue;
      if (entry.isDirectory()) {
        if (IGNORE_DIRS.has(entry.name)) continue;
        walk(path.join(dir, entry.name));
      } else {
        result.push(path.join(dir, entry.name));
      }
    }
  }

  walk(root);
  return result;
}

function chunkFile(
  repo: RepoMetadata,
  absolutePath: string,
  options?: { maxChars?: number; overlap?: number },
): FileChunk[] {
  const relPath = path.relative(repo.rootPath, absolutePath);
  const raw = fs.readFileSync(absolutePath, "utf8");
  const lines = raw.split(/\r?\n/);

  const maxChars = options?.maxChars ?? 2000;
  const overlap = options?.overlap ?? 200;

  const chunks: FileChunk[] = [];
  let current: string[] = [];
  let startLine = 1;

  for (let i = 0; i < lines.length; i += 1) {
    const next = [...current, lines[i]];
    if (next.join("\n").length > maxChars && current.length > 0) {
      const endLine = startLine + current.length - 1;
      chunks.push({
        id: uuidv4(),
        repoId: repo.id,
        filePath: relPath,
        startLine,
        endLine,
        content: current.join("\n"),
      });

      const overlapLines = current.slice(
        Math.max(0, current.length - Math.floor(overlap / 80)),
      );
      current = [...overlapLines, lines[i]];
      startLine = endLine - overlapLines.length + 2;
    } else {
      current = next;
    }
  }

  if (current.length) {
    const endLine = startLine + current.length - 1;
    chunks.push({
      id: uuidv4(),
      repoId: repo.id,
      filePath: relPath,
      startLine,
      endLine,
      content: current.join("\n"),
    });
  }

  return chunks;
}

export async function indexRepository(repo: RepoMetadata): Promise<void> {
  const files = walkFiles(repo.rootPath);
  const allChunks: FileChunk[] = [];

  for (const file of files) {
    allChunks.push(...chunkFile(repo, file));
  }

  if (!allChunks.length) {
    return;
  }

  const canIndexWithAi = Boolean(process.env.OPENAI_API_KEY);
  if (!canIndexWithAi) {
    return;
  }

  const embeddings = await embedTexts(allChunks.map((c) => c.content));

  const records: EmbeddingRecord[] = allChunks.map((chunk, idx) => ({
    ...chunk,
    embedding: embeddings[idx],
  }));

  memoryVectorStore.upsertMany(records);
}

