import { invalidate } from "@react-three/fiber";
import { useLayoutEffect } from "react";
import type { ReactNode } from "react";

import { inTheAir, onTheGround } from "./entry.ts";
import type { EntryRef } from "./entry.ts";
import { useWalkKeys } from "./use-walk-keys.ts";
import type { HeldActions } from "./walk-actions.ts";

type BeforeWalkProps = { held: HeldActions; entry: EntryRef; onLeave: () => void };

export function BeforeWalk({ held, entry, onLeave }: BeforeWalkProps): ReactNode {
  useWalkKeys(held, entry, onLeave);
  useLayoutEffect(() => {
    entry.current = inTheAir();
    invalidate();
    return () => {
      entry.current = onTheGround();
    };
  }, [entry]);
  return null;
}
