export type Source = {
  content: string;
  metadata: Record<string, unknown>;
};

export type ChatMessage = {
  id: string;
  role: "user" | "assistant";
  content: string;
  sources?: Source[];
};

export type StreamStage = "idle" | "searching" | "generating";
