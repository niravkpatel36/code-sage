"use client";

import { FormEvent, useState } from "react";
import { FileTree } from "@/components/FileTree";
import { CodeViewer } from "@/components/CodeViewer";
import { ExplanationPanel } from "@/components/ExplanationPanel";
import { ChatPanel } from "@/components/ChatPanel";

async function ingestGithubRepo(githubUrl: string) {
  const res = await fetch("/api/repo/ingest", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ githubUrl }),
  });

  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data.error ?? "Failed to ingest GitHub repo");
  }

  return (await res.json()) as {
    repoId: string;
    name: string;
    aiEnabled?: boolean;
    warning?: string;
  };
}

async function ingestZipFile(file: File) {
  const formData = new FormData();
  formData.append("file", file);

  const res = await fetch("/api/repo/ingest", {
    method: "POST",
    body: formData,
  });

  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data.error ?? "Failed to ingest uploaded repo");
  }

  return (await res.json()) as {
    repoId: string;
    name: string;
    aiEnabled?: boolean;
    warning?: string;
  };
}

export default function Home() {
  const [githubUrl, setGithubUrl] = useState("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [selectedFilePath, setSelectedFilePath] = useState<string | undefined>();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [warning, setWarning] = useState<string | null>(null);
  const [currentRepo, setCurrentRepo] = useState<{ id: string; name: string }>();

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setWarning(null);

    if (!githubUrl && !selectedFile) {
      setError("Provide a GitHub URL or upload a ZIP file.");
      return;
    }

    try {
      setIsSubmitting(true);
      let result: {
        repoId: string;
        name: string;
        aiEnabled?: boolean;
        warning?: string;
      };

      if (githubUrl) {
        result = await ingestGithubRepo(githubUrl);
      } else if (selectedFile) {
        result = await ingestZipFile(selectedFile);
      } else {
        throw new Error("No input provided");
      }

      setCurrentRepo({ id: result.repoId, name: result.name });
      setSelectedFilePath(undefined);
      setWarning(result.warning ?? null);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Failed to ingest repository.";
      setError(message);
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="relative flex min-h-screen flex-col bg-zinc-950 text-zinc-50">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top_left,_rgba(16,185,129,0.15),transparent_42%),radial-gradient(circle_at_top_right,_rgba(59,130,246,0.12),transparent_35%)]" />
      <header className="relative z-10 border-b border-zinc-800/80 bg-zinc-950/80 px-6 py-4 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-emerald-400/30 bg-emerald-400/10 text-sm font-semibold text-emerald-300">
              CS
            </div>
            <div>
              <h1 className="text-lg font-semibold tracking-tight">Code Sage</h1>
              <p className="text-[11px] text-zinc-400">
                AI-assisted repository intelligence workspace
              </p>
            </div>
          </div>
          <p className="hidden text-xs text-zinc-400 md:block">
            Analyze GitHub and ZIP repositories
          </p>
        </div>
      </header>

      <main className="relative z-10 mx-auto flex w-full max-w-7xl flex-1 flex-col gap-4 px-6 py-5">
        <section className="rounded-xl border border-zinc-800 bg-zinc-900/70 p-4 shadow-[0_0_0_1px_rgba(255,255,255,0.02)]">
          <form
            onSubmit={handleSubmit}
            className="flex flex-col gap-3 md:flex-row md:items-end"
          >
            <div className="flex-1 space-y-2">
              <label className="block text-xs font-medium text-zinc-400">
                GitHub repository URL
              </label>
              <input
                type="url"
                placeholder="https://github.com/user/repo"
                value={githubUrl}
                onChange={(e) => setGithubUrl(e.target.value)}
                className="w-full rounded-md border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm outline-none transition focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500"
              />
            </div>

            <div className="space-y-2">
              <label className="block text-xs font-medium text-zinc-400">
                Or upload ZIP
              </label>
              <input
                type="file"
                accept=".zip"
                onChange={(e) =>
                  setSelectedFile(e.target.files?.[0] ?? null)
                }
                className="block w-56 text-xs text-zinc-300 file:mr-3 file:rounded-md file:border-0 file:bg-zinc-800 file:px-3 file:py-1.5 file:text-xs file:font-medium file:text-zinc-100 hover:file:bg-zinc-700"
              />
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="mt-2 inline-flex items-center justify-center rounded-md bg-emerald-500 px-4 py-2 text-sm font-semibold text-emerald-950 shadow-sm transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-60 md:mt-0"
            >
              {isSubmitting ? "Analyzing…" : "Analyze repo"}
            </button>
          </form>
          {error && (
            <p className="mt-2 text-xs text-red-400">
              {error}
            </p>
          )}
          {currentRepo && (
            <p className="mt-2 text-xs text-emerald-300">
              Connected to repo <span className="font-mono">{currentRepo.name}</span>{" "}
              (id: {currentRepo.id})
            </p>
          )}
          {warning && (
            <p className="mt-2 text-xs text-amber-300">
              {warning}
            </p>
          )}
        </section>

        <section className="flex min-h-[500px] flex-1 gap-4">
          <aside className="flex w-1/4 flex-col rounded-xl border border-zinc-800 bg-zinc-900/70 p-3">
            <h2 className="mb-2 text-xs font-semibold uppercase tracking-wide text-zinc-400">
              File tree
            </h2>
            <div className="flex-1 rounded border border-zinc-800 bg-zinc-950/40 p-1 text-xs text-zinc-200">
              <FileTree
                key={currentRepo?.id ?? "no-repo"}
                repoId={currentRepo?.id}
                onSelectFile={(path) => setSelectedFilePath(path)}
              />
            </div>
          </aside>

          <section className="flex w-1/2 flex-col rounded-xl border border-zinc-800 bg-zinc-900/70 p-3">
            <h2 className="mb-2 text-xs font-semibold uppercase tracking-wide text-zinc-400">
              Code viewer
            </h2>
            <div className="flex-1 rounded border border-zinc-800 bg-zinc-950/40 p-1 text-xs text-zinc-200">
              <CodeViewer
                key={`${currentRepo?.id ?? "no-repo"}:${selectedFilePath ?? "no-file"}`}
                repoId={currentRepo?.id}
                filePath={selectedFilePath}
              />
            </div>
          </section>

          <section className="flex w-1/4 flex-col rounded-xl border border-zinc-800 bg-zinc-900/70 p-3">
            <h2 className="mb-2 text-xs font-semibold uppercase tracking-wide text-zinc-400">
              AI explanation
            </h2>
            <div className="flex-1 rounded border border-zinc-800 bg-zinc-950/40 p-1 text-xs text-zinc-200">
              <ExplanationPanel repoId={currentRepo?.id} />
            </div>
          </section>
        </section>

        <section className="mt-2 rounded-xl border border-zinc-800 bg-zinc-900/70 p-3">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-semibold uppercase tracking-wide text-zinc-400">
              Code chat
            </h2>
            <p className="text-[10px] text-zinc-500">
              Ask questions once a repo is indexed.
            </p>
          </div>
          <div className="mt-2 h-60 rounded border border-zinc-800 bg-zinc-950/40 p-3 text-xs text-zinc-200">
            <ChatPanel repoId={currentRepo?.id} />
          </div>
        </section>
      </main>
    </div>
  );
}
