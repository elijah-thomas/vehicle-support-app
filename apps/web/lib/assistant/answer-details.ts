// What ran an answer, shown in small text under it (D29). Anything unknown is left out: Eve
// reports tokens but no list price (D22), and a stopped answer reports nothing.
export type AnswerDetails = {
  model: string | null;
  firstWordMs?: number;
  listPriceUsd?: number;
  tokens?: number;
};

const modelNames: Record<string, string> = {
  "anthropic/claude-sonnet-5.5": "Claude Sonnet 5.5",
  "google/gemini-3.8-flash": "Gemini 3.8 Flash",
};

export function formatAnswerDetails({ model, firstWordMs, listPriceUsd, tokens }: AnswerDetails): string | null {
  const parts = [
    model && (modelNames[model] ?? model),
    firstWordMs !== undefined && `first word ${(firstWordMs / 1000).toFixed(1)} s`,
    listPriceUsd ? `$${listPriceUsd.toFixed(4)} list price` : null,
    tokens ? `${tokens.toLocaleString("en-US")} tokens` : null,
  ].filter(Boolean);
  return parts.length > 0 ? parts.join(" · ") : null;
}
