"use client";

import { useEffect, useState } from "react";

interface CodeViewerProps {
  repoId?: string;
  filePath?: string;
  onExplain?(summary: string): void;
}

async function fetchFile(repoId: string, path: string) {
  const res = await fetch(
    `/api/repo/${encodeURIComponent(repoId)}/file?path=${encodeURIComponent(path)}`,
  );
  if (!res.ok) {
    throw new Error("Failed to load file content");
  }
  return (await res.json()) as { content: string };
}

export function CodeViewer({ repoId, filePath }: CodeViewerProps) {
  const [content, setContent] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!repoId || !filePath) return;

    let cancelled = false;
    fetchFile(repoId, filePath)
      .then((data) => {
        if (!cancelled) {
          setContent(data.content);
          setError(null);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : String(err));
        }
      });

    return () => {
      cancelled = true;
    };
  }, [repoId, filePath]);

  if (!repoId) {
    return (
      <div className="text-xs text-zinc-500">
        Connect a repository to view its code.
      </div>
    );
  }

  if (!filePath) {
    return (
      <div className="text-xs text-zinc-500">
        Select a file on the left to view its contents.
      </div>
    );
  }

  if (error) {
    return <div className="text-xs text-red-400">{error}</div>;
  }

  if (content === null) {
    return <div className="text-xs text-zinc-500">Loading file…</div>;
  }

  return (
    <pre className="max-h-full flex-1 overflow-auto rounded bg-zinc-950/60 p-3 text-[11px] leading-relaxed text-zinc-100">
      <code>{content}</code>
    </pre>
  );
}

