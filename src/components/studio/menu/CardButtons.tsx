import type { ReactNode } from "react";

import type { Card } from "../readings/waiting-cards.ts";

type CardButtonsProps = {
  card: Card;
  isHere: boolean;
  isBusy: boolean;
  onOpen: () => void;
  onTryAgain: () => void;
  onDelete: () => void;
};

export function CardButtons({ card, isHere, isBusy, onOpen, onTryAgain, onDelete }: CardButtonsProps): ReactNode {
  const { ready, failed, underWay } = card;
  if (underWay.length > 0) {
    return (
      <button key="cancel" type="button" className="quiet" onClick={onDelete}>
        Cancel
      </button>
    );
  }
  return (
    <div className="card-buttons">
      {ready.length > 0 && (
        <button type="button" className="quiet" aria-disabled={isBusy} onClick={isBusy ? undefined : onOpen}>
          {isHere ? "Add to this home" : "Open"}
        </button>
      )}
      <div className="card-buttons">
        {failed.some(({ canTryAgain }) => canTryAgain) && (
          <button type="button" className="quiet" onClick={onTryAgain}>
            Try again
          </button>
        )}
        <button type="button" className="quiet" onClick={onDelete}>
          Delete
        </button>
      </div>
    </div>
  );
}
