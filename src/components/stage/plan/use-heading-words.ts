import { useEffect, useEffectEvent } from "react";
import type { RefObject } from "react";

import { forward } from "../../../lib/plan/walk.ts";
import { wayOf } from "../../../lib/plan/ways.ts";
import type { PoseStore } from "../pose-store.ts";

const TURNING = new Set(["ArrowLeft", "ArrowRight"]);
const PAUSE = 600;

export function useHeadingWords(
  person: RefObject<HTMLElement | null>,
  poses: PoseStore,
  onSay: ((text: string) => void) | undefined,
): void {
  const describe = useEffectEvent(() => {
    const pose = poses.get();
    if (pose) {
      onSay?.(`You face ${wayOf(forward(pose.heading))}`);
    }
  });

  useEffect(() => {
    const { current } = person;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const listeners = new AbortController();
    const { signal } = listeners;
    current?.addEventListener("keydown", () => clearTimeout(timer), { signal });
    current?.addEventListener(
      "keyup",
      ({ key }) => {
        if (TURNING.has(key)) {
          clearTimeout(timer);
          timer = setTimeout(() => describe(), PAUSE);
        }
      },
      { signal },
    );
    return () => {
      clearTimeout(timer);
      listeners.abort();
    };
  }, [person]);
}
