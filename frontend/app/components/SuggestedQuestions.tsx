const QUESTIONS = [
  "What is your refund policy?",
  "Do you sell gaming laptops?",
  "How long is the warranty on electronics?",
];

export function SuggestedQuestions({
  onSelect,
}: {
  onSelect: (question: string) => void;
}) {
  return (
    <div className="flex flex-wrap justify-center gap-2 px-4">
      {QUESTIONS.map((q) => (
        <button
          key={q}
          onClick={() => onSelect(q)}
          className="rounded-full border border-zinc-300 px-4 py-2 text-sm text-zinc-700 transition-colors hover:border-blue-500 hover:text-blue-600 dark:border-zinc-700 dark:text-zinc-300 dark:hover:border-blue-500 dark:hover:text-blue-400"
        >
          {q}
        </button>
      ))}
    </div>
  );
}
