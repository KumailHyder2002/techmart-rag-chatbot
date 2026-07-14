"use client";

import { useCallback, useRef, useState } from "react";
import type { ChatMessage, Source, StreamStage } from "./types";

const BACKEND_URL =
  process.env.NEXT_PUBLIC_BACKEND_URL ?? "http://localhost:8000";

function makeId() {
  return Math.random().toString(36).slice(2);
}

export function useChat() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [stage, setStage] = useState<StreamStage>("idle");
  const [error, setError] = useState<string | null>(null);
  const isStreaming = stage !== "idle";
  const historyRef = useRef<{ role: string; content: string }[]>([]);

  const sendMessage = useCallback(async (question: string) => {
    const trimmed = question.trim();
    if (!trimmed || isStreaming) return;

    setError(null);
    setMessages((prev) => [
      ...prev,
      { id: makeId(), role: "user", content: trimmed },
    ]);

    const assistantId = makeId();
    setStage("searching");

    try {
      const res = await fetch(`${BACKEND_URL}/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: trimmed,
          history: historyRef.current,
        }),
      });

      if (!res.ok || !res.body) {
        throw new Error(`Backend responded with ${res.status}`);
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      let assistantAdded = false;
      let assistantContent = "";
      let pendingSources: Source[] = [];

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const parts = buffer.split("\n\n");
        buffer = parts.pop() ?? "";

        for (const part of parts) {
          const line = part.trim();
          if (!line.startsWith("data:")) continue;
          const jsonStr = line.slice("data:".length).trim();
          if (!jsonStr) continue;

          const event = JSON.parse(jsonStr) as {
            type: "sources" | "token" | "done";
            payload: unknown;
          };

          if (event.type === "sources") {
            setStage("generating");
            pendingSources = event.payload as Source[];
          } else if (event.type === "token") {
            assistantContent += event.payload as string;
            if (!assistantAdded) {
              setMessages((prev) => [
                ...prev,
                {
                  id: assistantId,
                  role: "assistant",
                  content: assistantContent,
                  sources: pendingSources,
                },
              ]);
              assistantAdded = true;
            } else {
              setMessages((prev) =>
                prev.map((m) =>
                  m.id === assistantId ? { ...m, content: assistantContent } : m
                )
              );
            }
          } else if (event.type === "done") {
            historyRef.current = [
              ...historyRef.current,
              { role: "user", content: trimmed },
              { role: "assistant", content: assistantContent },
            ];
          }
        }
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong. Please try again."
      );
    } finally {
      setStage("idle");
    }
  }, [isStreaming]);

  return { messages, stage, isStreaming, error, sendMessage };
}
