import type { ReactNode } from "react";

import type { WaitingHome } from "../../../lib/readings.ts";
import { useLookingOut } from "../readings/use-looking-out.ts";
import { cardsOf, describeCard } from "../readings/waiting-cards.ts";
import type { Autosave } from "../saving/autosave.ts";
import { useSaveState } from "../saving/use-save-state.ts";
import type { Work } from "../saving/work.ts";
import type { Homes } from "../use-homes.ts";
import { WaitingCard } from "./WaitingCard.tsx";

type WaitingHomesProps = { homes: Homes; autosave: Autosave<Work>; onOpen: (home: WaitingHome) => void };

export function WaitingHomes({ homes, autosave, onOpen }: WaitingHomesProps): ReactNode {
  const { home, building, progress, waiting } = homes;
  const isSaved = useSaveState(autosave, ({ status }) => status === "saved");
  const heldFloors = [...home.floors, ...(building?.floors ?? []).flatMap(({ floor }) => floor ?? [])];
  const held = heldFloors.flatMap(({ task }) => task ?? []);
  const cards = cardsOf(waiting.homes, { held, followed: progress?.reading });
  const isUnderWay = cards.some(({ underWay }) => underWay.length > 0);
  useLookingOut(waiting, `${home.id} ${held.length > 0 && isSaved}`, isUnderWay);
  const { isAnswering, refresh, drop } = waiting;
  const news = cards.map((card) => `${card.home.title}: ${describeCard(card, isAnswering).join(" ")}`);
  return (
    <>
      <p className="sr-only" role="status">
        {news.join(" ")}
      </p>
      <div className="waiting-homes">
        {cards.map((card) => (
          <WaitingCard
            key={card.home.id}
            card={card}
            lines={describeCard(card, isAnswering)}
            isHere={autosave.fableForReading.id === card.home.fable}
            isBusy={progress !== null}
            onOpen={() => onOpen(card.home)}
            onChanged={refresh}
            onDeleted={() => drop(card.home.id)}
          />
        ))}
      </div>
    </>
  );
}
