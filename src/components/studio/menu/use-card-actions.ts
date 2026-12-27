import { useRef, useState } from "react";

import { useSession } from "../../account/use-session.ts";
import { SignedOutError } from "../../signed-out-error.ts";
import { explainToUser } from "../explain-to-user.ts";
import { cancelReading, tryAgain } from "../readings/readings-api.ts";
import type { Card } from "../readings/waiting-cards.ts";
import type { WaitingCardProps } from "./WaitingCard.tsx";

export type CardActions = { problem: string | null; tryAgain: () => void; discard: () => void };

const NEVER = new AbortController().signal;

export function useCardActions(
  { home, failed }: Card,
  { onChanged, onDeleted }: Pick<WaitingCardProps, "onChanged" | "onDeleted">,
): CardActions {
  const { userId: ownerId, noteSignedOut } = useSession();
  const [problem, setProblem] = useState<string | null>(null);
  const isWorking = useRef(false);

  async function act(work: () => Promise<void>, onDone?: () => void): Promise<void> {
    if (isWorking.current) {
      return;
    }
    isWorking.current = true;
    setProblem(null);
    try {
      await work();
      onDone?.();
    } catch (error) {
      setProblem(explainToUser(error));
      if (error instanceof SignedOutError) {
        noteSignedOut();
      }
    }
    await onChanged();
    isWorking.current = false;
  }

  return {
    problem,
    tryAgain: () => {
      const tries = failed
        .filter(({ canTryAgain }) => canTryAgain)
        .map(({ position, tryNumber }) => ({ position, tryNumber }));
      void act(async () => tryAgain(home.id, tries, { ownerId, signal: NEVER }));
    },
    discard: () => {
      void act(async () => cancelReading(home.id, ownerId), onDeleted);
    },
  };
}
