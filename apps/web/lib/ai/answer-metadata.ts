import type { TextStreamPart, ToolSet } from "ai";
import type { AnswerDetails } from "@/lib/assistant/answer-details";
import { summarizeUsage } from "./usage";

type FinishedStep = Extract<TextStreamPart<ToolSet>, { type: "finish-step" }>;

// Watches one answer's stream and, when it finishes, returns what ran it: the model AI Gateway
// used, the wait for the first word since the request arrived, and the list price (D22).
export function answerMetadata(startedAt: number) {
  const steps: FinishedStep[] = [];
  let firstWordMs: number | undefined;

  return ({ part }: { part: TextStreamPart<ToolSet> }): AnswerDetails | undefined => {
    if (part.type === "text-delta") firstWordMs ??= Date.now() - startedAt;
    if (part.type === "finish-step") steps.push(part);
    if (part.type !== "finish") return undefined;
    const { model, marketCostUsd } = summarizeUsage(steps);
    return { model, firstWordMs, listPriceUsd: marketCostUsd };
  };
}
