"use client";

import { useEffect, useState } from "react";

interface ExplanationPanelProps {
  repoId?: string;
}

async function fetchSummary(repoId: string) {
  const res = await fetch(`/api/repo/${encodeURIComponent(repoId)}/summary`);
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data.error ?? "Failed to generate summary");
  }
  return (await res.json()) as { summary: string };
}

export function ExplanationPanel({ repoId }: ExplanationPanelProps) {
  const [summary, setSummary] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setSummary(null);
    setError(null);
  }, [repoId]);

  const handleGenerate = async () => {
    if (!repoId) return;
    try {
      setLoading(true);
      setError(null);
      const data = await fetchSummary(repoId);
      setSummary(data.summary);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setLoading(false);
    }
  };

  if (!repoId) {
    return (
      <div className="text-xs text-zinc-500">
        Connect a repository to see AI explanations.
      </div>
    );
  }

  return (
    <div className="flex h-full flex-col gap-2">
      <button
        type="button"
        onClick={handleGenerate}
        disabled={loading}
        className="inline-flex items-center justify-center rounded-md bg-emerald-500 px-3 py-1.5 text-[11px] font-semibold text-emerald-950 shadow-sm transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {loading ? "Summarizing…" : "Generate project summary"}
      </button>

      {error && <div className="text-[11px] text-red-400">{error}</div>}

      {summary ? (
        <div className="mt-1 flex-1 overflow-auto rounded border border-zinc-800 bg-zinc-950/40 p-2 text-[11px] leading-relaxed text-zinc-100">
          {summary.split("\n").map((line) => (
            <p key={line} className="mb-1">
              {line}
            </p>
          ))}
        </div>
      ) : (
        !loading && (
          <div className="mt-1 flex-1 rounded border border-dashed border-zinc-800 bg-zinc-950/40 p-2 text-[11px] text-zinc-500">
            Click “Generate project summary” to get a high-level overview,
            important files, and architecture notes.
          </div>
        )
      )}
    </div>
  );
}

