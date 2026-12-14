"use client";

import { activeTurn, runs, turns } from "eve/events";
import { useEveAgent, type EveMessage } from "eve/react";
import { useState, useSyncExternalStore } from "react";
import { AgentChatPlaceholder, AgentChatView, type ChatViewMessage } from "@/components/assistant/agent-chat-view";
import type { AnswerDetails } from "@/lib/assistant/answer-details";
import type { AiErrorCode } from "@/lib/assistant/ai-request-error";
import type { Suggestion } from "@/lib/assistant/assistant-suggestions";
import { endEveSession, loadEveSession, storeEveSession } from "@/lib/assistant/eve-chat-session";

type Props = { vin: string | null; suggestions: Promise<Suggestion[]> | null };

const subscribeNever = () => () => {};
// The Eve version of the Ask tab (D28). Same panel as the AI SDK version; the conversation lives
// on the server, and the tab keeps only its ID.
export function EveChat(props: Props) {
  const hydrated = useSyncExternalStore(subscribeNever, () => true, () => false);
  const vin = hydrated ? props.vin : null;
  if (vin === null) return <AgentChatPlaceholder />;
  return <EveChatPanel key={vin} vin={vin} suggestions={props.suggestions} />;
}

function EveChatPanel({ vin, suggestions }: { vin: string; suggestions: Promise<Suggestion[]> | null }) {
  const [saved] = useState(() => loadEveSession(vin));
  const agent = useEveAgent({
    // The channel binds the conversation to this vehicle when it starts (agent/channels/eve.ts).
    headers: { "x-vehicle-vin": vin },
    initialSession: saved ? { sessionId: saved, streamIndex: 0 } : undefined,
    resume: saved !== null,
    onSessionChange: (session) => storeEveSession(vin, session?.sessionId ?? null),
  });

  const turn = activeTurn(agent.view);
  const modelStarted = turn ? runs(agent.view, { turnId: turn.turnId }).length > 0 : false;
  const lastQuestion = agent.messages.findLast((message) => message.role === "user");

  return (
    <AgentChatView
      vin={vin}
      suggestions={suggestions}
      messages={withoutRetriedFailures(agent.messages).map((message) => ({
        ...toViewMessage(message),
        details: detailsOf(agent.view, message),
      }))}
      busy={agent.status !== "idle" || turn !== undefined}
      reading={turn !== undefined && !modelStarted}
      answering={modelStarted}
      settled={agent.status === "idle" && turn === undefined}
      error={errorCode(agent)}
      // A failed send also lands in agent.error, which the panel shows.
      onSend={(text) => agent.send(text).catch(() => {})}
      onStop={() => agent.cancel().catch(() => {})}
      onRetry={() => {
        const text = lastQuestion ? textsOf(lastQuestion).join("") : "";
        if (text) agent.send(text).catch(() => {});
      }}
      onNewChat={() => {
        // The old conversation can't be reached again, so close it on the server too (D28).
        const previous = loadEveSession(vin);
        if (previous) endEveSession(vin, previous);
        storeEveSession(vin, null);
        agent.newSession();
      }}
    />
  );
}

function errorCode(agent: ReturnType<typeof useEveAgent>): AiErrorCode | null {
  // The Firewall's rate limit (D23) answers before Eve does.
  if (agent.error) return "status" in agent.error && agent.error.status === 429 ? "rate_limited" : "failed";
  const outcome = turns(agent.view).at(-1)?.outcome;
  if (outcome === "failed") return "failed";
  // A turn the limits hook cancelled (agent/hooks/limits.ts) has no cause; one the advisor
  // stopped names the cancel request, and shows no error.
  if (outcome === "cancelled") {
    const settled = agent.events.findLast((event) => event.type === "turn.settled");
    const cause = settled && "data" in settled ? (settled.data as { cause?: unknown }).cause : undefined;
    if (cause === undefined) return "failed";
  }
  return null;
}

// A question whose send failed stays in the list, marked failed. Once Try again sends it again
// and Eve confirms it, the failed copy is left out so the question shows once.
function withoutRetriedFailures(messages: readonly EveMessage[]): EveMessage[] {
  const failed = (message: EveMessage) => message.metadata?.status === "failed";
  const confirmed = new Set(messages.filter((m) => m.role === "user" && !failed(m)).map((m) => textsOf(m).join("")));
  return messages.filter((message) => !(message.role === "user" && failed(message) && confirmed.has(textsOf(message).join(""))));
}

function textsOf(message: EveMessage): string[] {
  return message.parts.flatMap((part) => (part.type === "text" ? [part.text] : []));
}

// Tokens only: Eve doesn't report the list price (D22), and it names the model asked for, which is
// wrong when AI Gateway falls back to Gemini (D15). Shown once the turn is complete.
function detailsOf(view: ReturnType<typeof useEveAgent>["view"], message: EveMessage): AnswerDetails | undefined {
  const { turnId, status } = message.metadata ?? {};
  if (message.role !== "assistant" || !turnId || status !== "complete") return undefined;
  const used = runs(view, { turnId }).filter((run) => run.usage);
  return {
    model: null,
    tokens: used.reduce((sum, run) => sum + (run.usage?.inputTokens ?? 0) + (run.usage?.outputTokens ?? 0), 0),
  };
}

// Eve's tool states, in the AI SDK names the tool chip already shows.
const toolStates: Record<string, string> = {
  completed: "output-available",
  failed: "output-error",
  rejected: "output-error",
  cancelled: "output-error",
};

function toViewMessage(message: EveMessage): ChatViewMessage {
  return {
    id: message.id,
    role: message.role,
    texts: textsOf(message),
    tools: message.parts.flatMap((part) =>
      part.type === "tool" && !part.hidden ? [{ type: `tool-${part.name}`, state: toolStates[part.state] }] : [],
    ),
  };
}
