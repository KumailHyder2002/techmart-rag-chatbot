import type { ChatMessage } from "../lib/types";
import { SourcesPanel } from "./SourcesPanel";

export function MessageBubble({ message }: { message: ChatMessage }) {
  const isUser = message.role === "user";

  return (
    <div className={`flex w-full ${isUser ? "justify-end" : "justify-start"}`}>
      <div className={`flex max-w-[80%] flex-col ${isUser ? "items-end" : "items-start"}`}>
        {!isUser && (
          <div className="mb-1 flex items-center gap-2">
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-blue-600 text-xs font-semibold text-white">
              N
            </span>
            <span className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
              Neal — TechMart Support
            </span>
          </div>
        )}
        <div
          className={`rounded-2xl px-4 py-2 text-sm whitespace-pre-wrap ${
            isUser
              ? "bg-blue-600 text-white rounded-br-sm"
              : "bg-zinc-100 text-zinc-900 rounded-bl-sm dark:bg-zinc-800 dark:text-zinc-100"
          }`}
        >
          {message.content}
        </div>
        {!isUser && message.sources && <SourcesPanel sources={message.sources} />}
      </div>
    </div>
  );
}
