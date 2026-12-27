import type { ReactNode } from "react";

import type { WaitingFloor } from "../../../lib/readings.ts";
import { stayOnEscape } from "../../stay-on-escape.ts";
import { takeFocus } from "../../take-focus.ts";
import { nameFloors } from "../readings/waiting-cards.ts";

type DeleteQuestionProps = { floors: WaitingFloor[]; onDelete: () => void; onKeep: () => void };

export function DeleteQuestion({ floors, onDelete, onKeep }: DeleteQuestionProps): ReactNode {
  const question = `Delete ${nameFloors(floors)}?`;
  return (
    <div ref={stayOnEscape(onKeep)} className="sure" role="group" aria-label={question}>
      <p>{question}</p>
      <div className="card-buttons">
        <button type="button" className="danger" onClick={onDelete}>
          Delete
        </button>
        <button ref={takeFocus} type="button" className="quiet" onClick={onKeep}>
          Keep
        </button>
      </div>
    </div>
  );
}
