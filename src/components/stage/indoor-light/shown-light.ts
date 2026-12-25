import { Color, DataUtils } from "three";

import { ATLAS_SIZE, SPOTS } from "./chart.ts";
import type { Chart, Triple } from "./chart.ts";
import type { LampSheet } from "./lamp-sheet.ts";
import { lampAtlas, lampColor, lightAtlas } from "./light-atlas.ts";

export const FIRST_FADE_SECONDS = 1.2;
const FADE_SECONDS = 0.3;
const LONGEST_FRAME = 1 / 30;
const NUMBERS = SPOTS * 4;

export class ShownLight {
  private before = new Float32Array(NUMBERS);
  private now = new Float32Array(NUMBERS);
  private goal = new Float32Array(NUMBERS);
  private readonly lampsBefore = new Color(0, 0, 0);
  private readonly lampsGoal = new Color(0, 0, 0);
  private share = 1;
  private used = 0;
  private seconds = FIRST_FADE_SECONDS;
  private hasShown = false;

  fadeTo(goal: Float32Array<ArrayBuffer>, lamps: Triple): void {
    this.lampsBefore.copy(lampColor.value);
    this.lampsGoal.fromArray(lamps);
    this.before = Float32Array.from(this.now);
    this.goal = goal;
    this.share = 0;
    this.seconds = this.hasShown ? FADE_SECONDS : FIRST_FADE_SECONDS;
    this.hasShown = true;
  }

  move(places: { from: Chart | null; to: Chart }[]): void {
    const moved = new Float32Array(NUMBERS);
    this.used = Math.max(0, ...places.map(({ to }) => (to.top + to.rows) * ATLAS_SIZE * 4));
    for (const { from, to } of places) {
      if (from && from.columns === to.columns && from.rows === to.rows) {
        copyChart(this.now, from, moved, to);
      }
    }
    this.now = moved;
  }

  step(seconds: number): boolean {
    if (this.share === 1) {
      return false;
    }
    this.share = Math.min(1, this.share + Math.min(seconds, LONGEST_FRAME) / this.seconds);
    const { before, now, goal, share, used } = this;
    for (let index = 0; index < used; index++) {
      const value = (before[index] ?? 0) * (1 - share) + (goal[index] ?? 0) * share;
      now[index] = value;
      lightAtlas.numbers[index] = DataUtils.toHalfFloat(value);
    }
    lampColor.value.lerpColors(this.lampsBefore, this.lampsGoal, share);
    lightAtlas.picture.needsUpdate = true;
    return true;
  }

  clear(): void {
    this.share = 1;
    this.now.fill(0);
    lightAtlas.numbers.fill(0);
    lightAtlas.picture.needsUpdate = true;
    lightAtlas.picture.dispose();
    lampColor.value.set(0, 0, 0);
    lampAtlas.picture.dispose();
  }
}

export function showLampSheet(sheet: LampSheet): void {
  lampAtlas.numbers.fill(0);
  lampAtlas.numbers.set(sheet);
  lampAtlas.picture.needsUpdate = true;
}

function copyChart(source: Float32Array, from: Chart, target: Float32Array, to: Chart): void {
  for (let row = 0; row < to.rows; row++) {
    const start = ((from.top + row) * ATLAS_SIZE + from.left) * 4;
    const values = source.subarray(start, start + from.columns * 4);
    target.set(values, ((to.top + row) * ATLAS_SIZE + to.left) * 4);
  }
}
