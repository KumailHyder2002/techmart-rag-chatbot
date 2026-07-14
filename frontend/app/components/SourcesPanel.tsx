"use client";

import { useState } from "react";
import type { Source } from "../lib/types";

export function SourcesPanel({ sources }: { sources: Source[] }) {
  const [open, setOpen] = useState(false);

  if (!sources.length) return null;

  return (
    <div className="mt-2 w-full">
      <button
        onClick={() => setOpen((o) => !o)}
        className="flex items-center gap-1 text-xs font-medium text-zinc-500 hover:text-zinc-700 dark:text-zinc-400 dark:hover:text-zinc-200"
      >
        <span className={`inline-block transition-transform ${open ? "rotate-90" : ""}`}>
          ▶
        </span>
        {sources.length} source{sources.length > 1 ? "s" : ""}
      </button>
      {open && (
        <ul className="mt-2 flex flex-col gap-2">
          {sources.map((source, i) => (
            <li
              key={i}
              className="rounded-lg border border-zinc-200 bg-zinc-50 p-2 text-xs text-zinc-600 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-400"
            >
              <div className="mb-1 font-mono font-medium text-zinc-500 dark:text-zinc-400">
                {typeof source.metadata?.source === "string"
                  ? source.metadata.source
                  : "unknown source"}
              </div>
              <p className="line-clamp-3 whitespace-pre-wrap">{source.content}</p>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
