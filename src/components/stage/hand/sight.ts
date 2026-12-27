import { invalidate } from "@react-three/fiber";

import { pieceAhead } from "../../../lib/plan/furniture/piece-ahead.ts";
import type { SeenPiece, Sights } from "../../../lib/plan/furniture/piece-ahead.ts";
import type { Gaze } from "../../../lib/plan/furniture/place-ahead.ts";

export class Sight {
  private readonly listeners = new Set<() => void>();
  private sights: Sights | null = null;
  private seen: SeenPiece | null = null;

  readonly subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  readonly get = (): SeenPiece | null => this.seen;

  open(sights: Sights): void {
    this.sights = sights;
    invalidate();
  }

  close(): void {
    this.sights = null;
    this.look(null);
  }

  look(gaze: Gaze | null): void {
    const seen = gaze && this.sights && pieceAhead(gaze, this.sights);
    if (seen !== this.seen) {
      this.seen = seen;
      for (const listener of this.listeners) {
        listener();
      }
      invalidate();
    }
  }
}
