import type { NewMessage, Step } from "../../lib/assistant/conversation.ts";
import type { Turn } from "../assistant-tables.ts";

export type Earlier = { words: string; answer: string | null; steps: Step[] };

export function firstExchange({ home, words }: Pick<NewMessage, "home" | "words">, earlier: Earlier[]): Turn[] {
  return [
    ...earlier.flatMap((message) => [says("user", message.words), says("assistant", recall(message))]),
    { role: "user", content: [text(`<home>\n${home.replaceAll("<", "&lt;")}\n</home>`), text(words)] },
  ];
}

function recall({ answer, steps }: Earlier): string {
  if (answer !== null) {
    return answer;
  }
  const done = steps.flatMap(({ outcome, words }) => (outcome === "done" ? [words] : []));
  return `(This answer was stopped before it was finished. Done until then: ${done.length > 0 ? done.join("; ") : "nothing"}.)`;
}

function says(role: Turn["role"], words: string): Turn {
  return { role, content: [text(words)] };
}

function text(words: string): { type: "text"; text: string } {
  return { type: "text", text: words };
}
