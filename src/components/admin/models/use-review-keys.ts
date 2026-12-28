import { useEffect, useEffectEvent } from "react";

import { hasModifier, isInFormControl } from "../../keys.ts";
import { useSingleKeys } from "../../single-keys.ts";

type PressedKey = { letter: string; hasShift: boolean };

export function useReviewKeys(onPress: (pressed: PressedKey) => void): void {
  const isOn = useSingleKeys();

  const follow = useEffectEvent((event: KeyboardEvent) => {
    const isAnsweringQuestion = document.querySelector("dialog:modal") !== null;
    if (!event.repeat && !isAnsweringQuestion && !hasModifier(event) && !isInFormControl(event)) {
      onPress({ letter: event.key.toUpperCase(), hasShift: event.shiftKey });
    }
  });

  useEffect(() => {
    if (!isOn) {
      return;
    }
    const listen = (event: KeyboardEvent): void => follow(event);
    globalThis.addEventListener("keydown", listen);
    return () => globalThis.removeEventListener("keydown", listen);
  }, [isOn]);
}
