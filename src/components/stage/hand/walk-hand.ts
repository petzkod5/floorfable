import { invalidate } from "@react-three/fiber";

import type { ArrangedPiece } from "../../../lib/arrangement.ts";
import { asShown, checkerFor, isSamePlace } from "../../../lib/plan/furniture/arrange.ts";
import type { FloorToArrange, Place } from "../../../lib/plan/furniture/arrange.ts";
import type { ShownPiece } from "../../../lib/plan/furniture/catalog.ts";
import { describeRefusal } from "../../../lib/plan/furniture/describe-arranging.ts";
import { isStandingIn, placeAhead } from "../../../lib/plan/furniture/place-ahead.ts";
import type { Gaze } from "../../../lib/plan/furniture/place-ahead.ts";
import { nextStep } from "../../../lib/plan/furniture/turn-by-room.ts";
import type { Way } from "../../../lib/plan/furniture/turn-by-room.ts";
import type { ComingPieces } from "../coming-piece.ts";
import { DEGREE, Spin } from "./spin.ts";

export type InHand = { piece: ArrangedPiece; index: number; floor: FloorToArrange };
type Held = InHand & { shown: ShownPiece; describeProblem: (place: Place) => string | null };
type Aimed = { place: Place; whyNot: string | null };

const IN_YOUR_WAY = "You're standing there";
const SAME_PRESS = 300;

export class WalkHand {
  private readonly coming: ComingPieces;
  private readonly listeners = new Set<() => void>();
  private readonly spinning = new Spin();
  private held: Held | null = null;
  private angle = 0;
  private aimed: Aimed | null = null;
  private emptiedAt = -Infinity;

  constructor(coming: ComingPieces) {
    this.coming = coming;
  }

  readonly subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  readonly whyNot = (): string | null => this.aimed?.whyNot ?? null;

  now(): Aimed | null {
    return this.aimed;
  }

  take({ piece, index, floor }: InHand): void {
    const same = this.held?.piece.id === piece.id ? this.held : null;
    if (!same) {
      this.angle = piece.angle;
    }
    const refusalAt = checkerFor(floor, piece);
    this.held = {
      piece,
      index,
      floor,
      shown: same?.shown ?? asShown(piece, floor),
      describeProblem: (place) => {
        const refusal = refusalAt(place);
        return refusal && describeRefusal(refusal, piece);
      },
    };
    this.tell(null);
    invalidate();
  }

  empty(): void {
    if (this.held) {
      this.held = null;
      this.spinning.toward(null);
      this.coming.putAway();
      this.tell(null);
    }
  }

  aim(gaze: Gaze): void {
    if (!this.held || this.coming.get()?.isPlaced === true) {
      return;
    }
    this.angle += this.spinning.turnedSince(performance.now());
    if (this.spinning.isOn()) {
      invalidate();
    }
    const { shown, index, floor } = this.held;
    const place = placeAhead(gaze, floor.footing.walls, { ...shown, angle: this.angle });
    const whyNot = whyNotHere(this.held, place, gaze);
    if (this.isNews({ place, whyNot })) {
      this.tell({ place, whyNot });
      this.coming.show({ floor: index, piece: shown, place, verdict: whyNot === null ? "good" : "refused" });
    }
  }

  step(way: Way, alongRoom: number): void {
    this.angle = nextStep(this.angle, way, alongRoom);
    invalidate();
  }

  spin(way: Way | null): void {
    if (way) {
      this.angle += way === "left" ? DEGREE : -DEGREE;
    }
    this.spinning.toward(way);
    invalidate();
  }

  putDown(): void {
    this.coming.place();
    this.tell(null);
  }

  noteEmptied(): void {
    this.emptiedAt = performance.now();
  }

  wasJustEmptied(): boolean {
    return performance.now() - this.emptiedAt < SAME_PRESS;
  }

  private isNews({ place, whyNot }: Aimed): boolean {
    return !this.aimed || this.aimed.whyNot !== whyNot || !isSamePlace(this.aimed.place, place);
  }

  private tell(aimed: Aimed | null): void {
    this.aimed = aimed;
    for (const listener of this.listeners) {
      listener();
    }
  }
}

function whyNotHere({ shown, describeProblem }: Held, place: Place, { person }: Gaze): string | null {
  return describeProblem(place) ?? (isStandingIn(person, { ...shown, ...place }) ? IN_YOUR_WAY : null);
}
