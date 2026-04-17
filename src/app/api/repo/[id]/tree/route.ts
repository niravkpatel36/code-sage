import fs from "node:fs";
import path from "node:path";
import { NextRequest, NextResponse } from "next/server";
import { repoRegistry } from "@/lib/repos/registry";

interface TreeNode {
  name: string;
  path: string;
  type: "file" | "folder";
  children?: TreeNode[];
}

function buildTree(root: string, current: string): TreeNode[] {
  const entries = fs.readdirSync(current, { withFileTypes: true });
  const nodes: TreeNode[] = [];

  for (const entry of entries) {
    if (entry.name.startsWith(".")) continue;
    if (["node_modules", ".git", "dist", "build", ".next"].includes(entry.name)) {
      continue;
    }

    const fullPath = path.join(current, entry.name);
    const relPath = path.relative(root, fullPath);

    if (entry.isDirectory()) {
      nodes.push({
        name: entry.name,
        path: relPath,
        type: "folder",
        children: buildTree(root, fullPath),
      });
    } else {
      nodes.push({
        name: entry.name,
        path: relPath,
        type: "file",
      });
    }
  }

  // Sort folders first, then files, alphabetically
  return nodes.sort((a, b) => {
    if (a.type !== b.type) {
      return a.type === "folder" ? -1 : 1;
    }
    return a.name.localeCompare(b.name);
  });
}

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  const repo = repoRegistry.get(id);
  if (!repo) {
    return NextResponse.json({ error: "Unknown repo id" }, { status: 404 });
  }

  try {
    const tree = buildTree(repo.rootPath, repo.rootPath);
    return NextResponse.json({ repoId: repo.id, name: repo.name, tree });
  } catch (error) {
    console.error("[/api/repo/[id]/tree] Error:", error);
    return NextResponse.json(
      { error: "Failed to build file tree" },
      { status: 500 },
    );
  }
}

