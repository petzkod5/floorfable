import type { ReactNode } from "react";

import { isUnfinished } from "../../../lib/assistant/conversation.ts";
import type { Message, Step } from "../../../lib/assistant/conversation.ts";
import { withKeys } from "../../../lib/with-keys.ts";
import type { OfferedDeed } from "./bench.ts";
import { endingOf } from "./chat-state.ts";
import { StopButton } from "./StopButton.tsx";
import type { Assistant } from "./use-assistant.ts";

type ChatMessageProps = { message: Message; assistant: Assistant };

const MARKS: Record<Step["outcome"], { sign: string; words: string }> = {
  done: { sign: "✓", words: "Done: " },
  refused: { sign: "✕", words: "Not done: " },
  looked: { sign: "·", words: "" },
};

export function ChatMessage({ message, assistant }: ChatMessageProps): ReactNode {
  const { words, steps, state } = message;
  const ending = endingOf(message);
  return (
    <li>
      <p className="asked">
        <span className="sr-only">You: </span>
        {words}
      </p>
      {steps.length > 0 && <Steps steps={steps} />}
      {isUnfinished(message) && <Working message={message} assistant={assistant} />}
      {ending !== null && (
        <p className={state === "failed" ? "answer assistant-problem" : "answer"}>
          <span className="sr-only">Assistant: </span>
          {ending}
        </p>
      )}
      {state === "stopped" && (
        <p className="assistant-note">
          Stopped. {steps.some((step) => isDone(step)) && "What was done so far stays, and undo takes it back."}
        </p>
      )}
      <Choices message={message} assistant={assistant} />
    </li>
  );
}

function isDone({ outcome }: Step): boolean {
  return outcome === "done";
}

function Steps({ steps }: { steps: Step[] }): ReactNode {
  return (
    <ul className="steps">
      {withKeys(steps, ({ words }) => words).map(({ key, item: { outcome, words } }) => (
        <li key={key} data-outcome={outcome}>
          <span aria-hidden="true">{MARKS[outcome].sign}</span>
          <span>
            <span className="sr-only">{MARKS[outcome].words}</span>
            {words}
          </span>
        </li>
      ))}
    </ul>
  );
}

function Working({ message, assistant: { chat, state } }: ChatMessageProps): ReactNode {
  const words = message.state === "waiting" && message.round === 0 ? "Waiting for the assistant…" : "Working on it…";
  return (
    <div className="working">
      <p>{state.running === message.id && state.news !== null ? state.news : words}</p>
      <StopButton onStop={() => chat.stop()} />
    </div>
  );
}

function Choices({ message: { id, state, words }, assistant }: ChatMessageProps): ReactNode {
  const { chat, state: shown, isBusyElsewhere, accept } = assistant;
  const isLast = shown.messages.at(-1)?.id === id;
  const offers = shown.offers.filter((offer) => offer.message === id);
  const canAsk = isLast && shown.running === null;
  return (
    <div className="chat-choices">
      {offers.map((offer) => (
        <button
          key={offer.id}
          type="button"
          className={offer.deed.kind === "delete" ? "danger" : "quiet"}
          disabled={isBusyElsewhere}
          onClick={() => accept(offer)}
        >
          {nameDeed(offer.deed)}
        </button>
      ))}
      {canAsk && state === "paused" && (
        <button type="button" className="quiet" onClick={() => chat.goOn(id)}>
          Go on
        </button>
      )}
      {canAsk && state === "failed" && (
        <button type="button" className="quiet" onClick={() => chat.send(words)}>
          Ask again
        </button>
      )}
    </div>
  );
}

function nameDeed({ kind, name }: OfferedDeed): string {
  if (kind === "read-again") {
    return `Read the plan of ${name} again`;
  }
  return kind === "open" ? `Open ${name}` : `Delete ${name} for good`;
}
