"use client";

import { useEffect, useState } from "react";

type TreeNode = {
  name: string;
  path: string;
  type: "file" | "folder";
  children?: TreeNode[];
};

interface FileTreeProps {
  repoId?: string;
  onSelectFile(path: string): void;
}

async function fetchTree(repoId: string): Promise<TreeNode[]> {
  const res = await fetch(`/api/repo/${repoId}/tree`);
  if (!res.ok) {
    throw new Error("Failed to load file tree");
  }
  const data = await res.json();
  return data.tree as TreeNode[];
}

export function FileTree({ repoId, onSelectFile }: FileTreeProps) {
  const [tree, setTree] = useState<TreeNode[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!repoId) return;

    let cancelled = false;
    fetchTree(repoId)
      .then((t) => {
        if (!cancelled) {
          setTree(t);
          setError(null);
        }
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof Error ? err.message : String(err));
      });

    return () => {
      cancelled = true;
    };
  }, [repoId]);

  if (!repoId) {
    return (
      <div className="text-xs text-zinc-500">
        Connect a repository to view its files.
      </div>
    );
  }

  if (error) {
    return <div className="text-xs text-red-400">{error}</div>;
  }

  if (!tree) {
    return <div className="text-xs text-zinc-500">Loading file tree…</div>;
  }

  const renderNode = (node: TreeNode, depth: number) => {
    const padding = depth * 12;
    if (node.type === "folder") {
      return (
        <div key={node.path}>
          <div
            className="cursor-default px-1 py-0.5 text-xs font-medium text-zinc-300"
            style={{ paddingLeft: padding }}
          >
            📁 {node.name}
          </div>
          {node.children?.map((child) => renderNode(child, depth + 1))}
        </div>
      );
    }

    return (
      <button
        key={node.path}
        type="button"
        onClick={() => onSelectFile(node.path)}
        className="block w-full cursor-pointer px-1 py-0.5 text-left text-xs text-zinc-300 hover:bg-zinc-800/80"
        style={{ paddingLeft: padding + 12 }}
      >
        📄 {node.name}
      </button>
    );
  };

  return <div className="max-h-full overflow-auto">{tree.map((n) => renderNode(n, 0))}</div>;
}

