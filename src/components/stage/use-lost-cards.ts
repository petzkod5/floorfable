import { useRef, useState } from "react";

type LostCards = { count: number; onLost: () => void };

const TOO_SOON_MS = 30_000;

export function useLostCards(onGiveUp: () => void): LostCards {
  const [count, setCount] = useState(0);
  const lostAt = useRef(-Infinity);

  function onLost(): void {
    const now = performance.now();
    if (now - lostAt.current < TOO_SOON_MS) {
      onGiveUp();
    } else {
      setCount((before) => before + 1);
    }
    lostAt.current = now;
  }

  return { count, onLost };
}
