import { invalidate } from "@react-three/fiber";

import type { ArrangedPiece } from "../../../lib/arrangement.ts";
import { asShown, checkerFor, isSamePlace, placeOf } from "../../../lib/plan/furniture/arrange.ts";
import type { FloorToArrange, FurnitureEdit, Place } from "../../../lib/plan/furniture/arrange.ts";
import type { ShownPiece } from "../../../lib/plan/furniture/catalog.ts";
import { describeRefusal } from "../../../lib/plan/furniture/describe-arranging.ts";
import { isHanging } from "../../../lib/plan/furniture/hanging.ts";
import { hangAhead, isStandingIn, placeAhead } from "../../../lib/plan/furniture/place-ahead.ts";
import type { Gaze } from "../../../lib/plan/furniture/place-ahead.ts";
import { nextStep } from "../../../lib/plan/furniture/turn-by-room.ts";
import type { Way } from "../../../lib/plan/furniture/turn-by-room.ts";
import type { Units } from "../../../lib/plan/units.ts";
import type { PieceMove, PieceMoves } from "../piece-moves.ts";
import { editTo } from "../plan/take-hold.ts";
import type { Lifted } from "./carrying.ts";
import { Glide } from "./glide.ts";
import { DEGREE, Spin } from "./spin.ts";

export type InHand = {
  piece: ArrangedPiece;
  lifted: Lifted | null;
  index: number;
  floor: FloorToArrange;
  units: Units;
};
type Held = InHand & {
  start: Place | null;
  shown: ShownPiece;
  glide: Glide | null;
  describeProblem: (place: Place) => string | null;
};
type Aimed = { place: Place; whyNot: string | null };

const IN_YOUR_WAY = "You're standing there";
const SAME_PRESS = 300;

export class WalkHand {
  private readonly moves: PieceMoves;
  private readonly listeners = new Set<() => void>();
  private readonly spinning = new Spin();
  private held: Held | null = null;
  private lifted: PieceMove | null = null;
  private angle = 0;
  private aimed: Aimed | null = null;
  private emptiedAt = -Infinity;

  constructor(moves: PieceMoves) {
    this.moves = moves;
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

  take(next: InHand): void {
    const same = this.held?.piece.id === next.piece.id ? this.held : null;
    const start = placeInRoom(next);
    if (!same) {
      this.angle = next.piece.angle;
      this.returnLifted();
      this.lift(next, start);
    }
    this.held = {
      ...next,
      start,
      shown: same?.shown ?? asShown(next.piece, next.floor),
      glide: same?.glide ?? (start && new Glide(start, isHanging(next.piece))),
      describeProblem: problemsOf(next),
    };
    this.tell(null);
    invalidate();
  }

  empty(): void {
    if (this.held) {
      this.held = null;
      this.returnLifted();
      this.spinning.toward(null);
      this.moves.coming.putAway();
      this.tell(null);
    }
  }

  aim(gaze: Gaze): void {
    if (!this.held || this.moves.coming.get()?.isPlaced === true) {
      return;
    }
    this.angle += this.spinning.turnedSince(performance.now());
    const { shown, index } = this.held;
    const place = this.placeToward(gaze, this.held);
    if (this.spinning.isOn()) {
      invalidate();
    }
    const whyNot = whyNotHere(this.held, place, gaze);
    if (this.isNews({ place, whyNot })) {
      this.tell({ place, whyNot });
      this.moves.coming.show({ floor: index, piece: shown, place, verdict: whyNot === null ? "good" : "refused" });
    }
  }

  private placeToward(gaze: Gaze, { piece, shown, floor, glide }: Held): Place {
    const { walls, wallParts } = floor.footing;
    const turned = { ...shown, angle: this.angle };
    const ahead = isHanging(piece) ? hangAhead(gaze, wallParts, turned) : placeAhead(gaze, walls, turned);
    const place = glide?.toward(ahead, gaze) ?? ahead;
    if (glide?.isUnderway() === true) {
      invalidate();
    }
    return place;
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

  editFor(place: Place): FurnitureEdit | null {
    if (!this.held) {
      return null;
    }
    const { piece, start } = this.held;
    return start ? editTo(place, piece.id, start) : { kind: "add", piece, ...place };
  }

  putDown(): void {
    this.lifted = null;
    this.moves.coming.place();
    this.tell(null);
  }

  remove(): void {
    this.lifted = null;
    this.empty();
  }

  noteEmptied(): void {
    this.emptiedAt = performance.now();
  }

  wasJustEmptied(): boolean {
    return performance.now() - this.emptiedAt < SAME_PRESS;
  }

  private lift({ lifted }: InHand, start: Place | null): void {
    if (start && lifted) {
      this.lifted = { ...start, ...lifted };
      this.moves.tell({ ...this.lifted, isHidden: true });
    }
  }

  private returnLifted(): void {
    if (this.lifted) {
      this.moves.tell({ ...this.lifted, isHidden: false });
      this.lifted = null;
    }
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

function placeInRoom({ piece, lifted, floor }: InHand): Place | null {
  return lifted && placeOf(piece, floor);
}

function problemsOf({ piece, floor, units }: InHand): Held["describeProblem"] {
  const refusalAt = checkerFor(floor, piece);
  return (place) => {
    const refusal = refusalAt(place);
    return refusal && describeRefusal(refusal, piece, units);
  };
}

function whyNotHere({ shown, describeProblem }: Held, place: Place, { person }: Gaze): string | null {
  return describeProblem(place) ?? (isStandingIn(person, { ...shown, ...place }) ? IN_YOUR_WAY : null);
}
