import type { KeyboardEvent, SyntheticEvent } from "react";

type StayingOpen = { onCancel: (event: SyntheticEvent) => void; onKeyDown: (event: KeyboardEvent) => void };

export function stayOpenWhile(isWorking: boolean): StayingOpen {
  return {
    onCancel: (event) => {
      if (isWorking) {
        event.preventDefault();
      }
    },
    onKeyDown: (event) => {
      if (isWorking && event.key === "Escape") {
        event.preventDefault();
      }
    },
  };
}
