"use client";

import { FormEvent, useState } from "react";

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
}

interface ChatPanelProps {
  repoId?: string;
}

async function askQuestion(repoId: string, question: string) {
  const res = await fetch("/api/chat", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ repoId, question }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error ?? "Failed to get answer");
  }
  return data as { answer: string };
}

export function ChatPanel({ repoId }: ChatPanelProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!repoId || !input.trim()) return;

    const question = input.trim();
    setInput("");
    setError(null);

    const userMessage: ChatMessage = {
      id: `${Date.now()}-user`,
      role: "user",
      content: question,
    };
    setMessages((prev) => [...prev, userMessage]);

    try {
      setIsSending(true);
      const { answer } = await askQuestion(repoId, question);
      const assistantMessage: ChatMessage = {
        id: `${Date.now()}-assistant`,
        role: "assistant",
        content: answer,
      };
      setMessages((prev) => [...prev, assistantMessage]);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setIsSending(false);
    }
  }

  if (!repoId) {
    return (
      <div className="text-xs text-zinc-500">
        Connect and analyze a repo above to start chatting about its code.
      </div>
    );
  }

  return (
    <div className="flex h-full flex-col gap-2">
      <div className="flex-1 overflow-auto rounded border border-zinc-800 bg-zinc-950/40 p-2 text-[11px] leading-relaxed">
        {messages.length === 0 ? (
          <p className="text-zinc-500">
            Ask things like “What does this repo do?”, “Where is the API
            defined?”, or “Explain the authentication logic”.
          </p>
        ) : (
          messages.map((m) => (
            <div
              key={m.id}
              className={`mb-2 whitespace-pre-wrap ${
                m.role === "user"
                  ? "text-emerald-300"
                  : "text-zinc-100"
              }`}
            >
              <span className="font-semibold">
                {m.role === "user" ? "You" : "Code Sage"}:
              </span>{" "}
              {m.content}
            </div>
          ))
        )}
      </div>

      {error && <div className="text-[11px] text-red-400">{error}</div>}

      <form onSubmit={handleSubmit} className="flex items-center gap-2">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask a question about this codebase…"
          className="flex-1 rounded-md border border-zinc-700 bg-zinc-900 px-3 py-1.5 text-[11px] outline-none transition focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500"
        />
        <button
          type="submit"
          disabled={isSending || !input.trim()}
          className="inline-flex items-center justify-center rounded-md bg-emerald-500 px-3 py-1.5 text-[11px] font-semibold text-emerald-950 shadow-sm transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isSending ? "Thinking…" : "Send"}
        </button>
      </form>
    </div>
  );
}

