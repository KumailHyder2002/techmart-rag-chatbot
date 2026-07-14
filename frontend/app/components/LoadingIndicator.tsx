import type { StreamStage } from "../lib/types";

export function LoadingIndicator({ stage }: { stage: StreamStage }) {
  if (stage === "idle") return null;

  const label =
    stage === "searching" ? "Searching documents..." : "Generating answer...";

  return (
    <div className="flex justify-start">
      <div className="flex items-center gap-2 rounded-2xl rounded-bl-sm bg-zinc-100 px-4 py-2 text-sm text-zinc-500 dark:bg-zinc-800 dark:text-zinc-400">
        <span className="flex gap-1">
          <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-current [animation-delay:-0.3s]" />
          <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-current [animation-delay:-0.15s]" />
          <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-current" />
        </span>
        {label}
      </div>
    </div>
  );
}
