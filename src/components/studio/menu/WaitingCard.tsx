import { useRef, useState } from "react";
import type { ReactNode } from "react";

import { withKeys } from "../../../lib/with-keys.ts";
import { useFocusHeir } from "../../use-focus-heir.ts";
import type { Card } from "../readings/waiting-cards.ts";
import { CardButtons } from "./CardButtons.tsx";
import { DeleteQuestion } from "./DeleteQuestion.tsx";
import { useCardActions } from "./use-card-actions.ts";
import { useKeptFocus } from "./use-kept-focus.ts";

export type WaitingCardProps = {
  card: Card;
  lines: string[];
  isHere: boolean;
  isBusy: boolean;
  onOpen: () => void;
  onChanged: () => Promise<boolean>;
  onDeleted: () => void;
};

export function WaitingCard({
  card,
  lines,
  isHere,
  isBusy,
  onOpen,
  onChanged,
  onDeleted,
}: WaitingCardProps): ReactNode {
  const box = useRef<HTMLDivElement>(null);
  const [isAsked, setIsAsked] = useState(false);
  const { problem, tryAgain, discard } = useCardActions(card, { onChanged, onDeleted });
  useFocusHeir(box, ".home-button");
  useKeptFocus(box);
  const { ready, underWay, home } = card;
  const wouldLose = ready.length > 0;
  return (
    <div ref={box} className="note waiting" role="group" aria-label={home.title} tabIndex={-1}>
      <p>
        {home.title}
        {withKeys(lines, (line) => line).map(({ key, item: line }) => (
          <small key={key}>{line}</small>
        ))}
      </p>
      {problem !== null && (
        <strong className="reminder" role="alert">
          {problem}
        </strong>
      )}
      {isAsked && wouldLose ? (
        <DeleteQuestion floors={ready} onDelete={discard} onKeep={() => setIsAsked(false)} />
      ) : (
        <CardButtons
          card={card}
          isHere={isHere}
          isBusy={isBusy}
          onOpen={onOpen}
          onTryAgain={tryAgain}
          onDelete={wouldLose ? () => setIsAsked(true) : discard}
        />
      )}
      {underWay.length > 0 && <div className="tape" aria-hidden="true" />}
    </div>
  );
}
