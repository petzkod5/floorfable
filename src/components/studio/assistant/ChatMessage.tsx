import type { ReactNode } from "react";

import { isUnfinished } from "../../../lib/assistant/conversation.ts";
import type { Message, Step } from "../../../lib/assistant/conversation.ts";
import { withKeys } from "../../../lib/with-keys.ts";
import type { OfferedDeed } from "./bench.ts";
import { endingOf } from "./chat-state.ts";
import { PassingButton } from "./PassingButton.tsx";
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
        <p className="assistant-note">Stopped.{steps.some((step) => isDone(step)) && " What was done so far stays."}</p>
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
      <PassingButton label="Stop" onPress={() => chat.stop()} />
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
        <PassingButton
          key={offer.id}
          label={nameDeed(offer.deed)}
          isDanger={offer.deed.kind === "delete"}
          isOff={isBusyElsewhere}
          onPress={() => accept(offer)}
        />
      ))}
      {canAsk && state === "paused" && <PassingButton label="Go on" onPress={() => chat.goOn(id)} />}
      {canAsk && (state === "failed" || state === "stopped") && (
        <PassingButton label="Ask again" onPress={() => chat.send(words)} />
      )}
    </div>
  );
}

function nameDeed(deed: OfferedDeed): string {
  const { kind, name } = deed;
  if (kind === "read-again") {
    return `Read the plan of ${name} again${deed.isRedrawn ? " and replace the rooms you changed" : ""}`;
  }
  return kind === "open" ? `Open ${name}` : `Delete ${name} for good`;
}
