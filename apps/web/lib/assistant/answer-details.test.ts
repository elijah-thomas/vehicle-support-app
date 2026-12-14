import { expect, test } from "vitest";
import { formatAnswerDetails } from "./answer-details";

test("shows the model, the wait and the cost", () => {
  expect(formatAnswerDetails({ model: "anthropic/claude-sonnet-5.5", firstWordMs: 1140, listPriceUsd: 0.00523 })).toBe(
    "Claude Sonnet 5.5 · first word 1.1 s · $0.0052 list price",
  );
});

test("shows tokens for Eve, which reports no price", () => {
  expect(formatAnswerDetails({ model: "anthropic/claude-sonnet-5.5", tokens: 3210 })).toBe("Claude Sonnet 5.5 · 3,210 tokens");
});

test("leaves out what isn't known, and shows an unnamed model by its ID", () => {
  expect(formatAnswerDetails({ model: "vendor/new-model", listPriceUsd: 0 })).toBe("vendor/new-model");
  expect(formatAnswerDetails({ model: null })).toBeNull();
});
