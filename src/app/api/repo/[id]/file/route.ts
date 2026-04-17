import fs from "node:fs";
import path from "node:path";
import { NextRequest, NextResponse } from "next/server";
import { repoRegistry } from "@/lib/repos/registry";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  const repo = repoRegistry.get(id);
  if (!repo) {
    return NextResponse.json({ error: "Unknown repo id" }, { status: 404 });
  }

  const { searchParams } = new URL(request.url);
  const relPath = searchParams.get("path");
  if (!relPath) {
    return NextResponse.json(
      { error: "Missing 'path' query parameter" },
      { status: 400 },
    );
  }

  const fullPath = path.join(repo.rootPath, relPath);
  if (!fullPath.startsWith(repo.rootPath)) {
    return NextResponse.json({ error: "Invalid path" }, { status: 400 });
  }

  try {
    const content = fs.readFileSync(fullPath, "utf8");
    return NextResponse.json({ path: relPath, content });
  } catch (error) {
    console.error("[/api/repo/[id]/file] Error:", error);
    return NextResponse.json(
      { error: "Failed to read file content" },
      { status: 500 },
    );
  }
}

