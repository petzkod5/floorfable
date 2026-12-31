import type { Object3D, Scene } from "three";

import { haveSameShapes } from "../../../lib/plan/flooring/areas.ts";
import { CEILING_GLOW } from "../photo/indoors.ts";
import { totalFromAbove } from "../photo/photo-light.ts";
import type { SceneProps } from "../scene-props.ts";
import { hasSameLampModels } from "../store-models/shades/own-lamps.ts";
import type { Chart, Triple } from "./chart.ts";
import { daylightNow, skyColors } from "./daylight-now.ts";
import { LONGEST_FRAME } from "./eyes.ts";
import { recallHome, recallOtherFurniture, rememberHome } from "./known-homes.ts";
import type { Roofs } from "./known-homes.ts";
import { LightWorkers } from "./light-workers.ts";
import type { Light } from "./messages.ts";
import type { Patch } from "./patches.ts";
import { PatientFrames } from "./patient-frames.ts";
import { shaftsOf } from "./shafts.ts";
import { showLampSheet, ShownLight } from "./shown-light.ts";
import { colorsOf, glowsOf, patchesWithCharts, pointToAtlas, surveyHome } from "./survey-home.ts";
import type { Survey } from "./survey-home.ts";

type Shown = Pick<SceneProps, "house" | "furniture" | "coats" | "flooring">;
type Measured = { survey: Survey; workers: LightWorkers; colors: Float32Array<ArrayBuffer> };

const BETWEEN_STEPS = 0.05;

export class LightKeeper {
  private readonly shown = new ShownLight();
  private readonly frames: PatientFrames;
  private measured: Measured | null = null;
  private shownIn: Survey | null = null;
  private isWaiting = false;
  private sinceStep = 0;
  private day = "";
  private lamps: Triple = [0, 0, 0];
  private seen: Shown | null = null;

  constructor(draw: () => void) {
    this.frames = new PatientFrames(draw);
  }

  get hasLight(): boolean {
    return this.shownIn !== null;
  }

  private get isTracing(): boolean {
    return this.measured !== null && this.measured.survey !== this.shownIn;
  }

  follow(root: Object3D, scene: Scene, shown: Shown): void {
    if (!this.seen || !hasSameShape(this.seen, shown)) {
      this.measure(root, shown.house);
    } else if (!hasSameLampModels(this.seen.furniture, shown.furniture)) {
      if (this.isTracing) {
        return;
      }
      this.measure(root, shown.house);
    } else if (this.measured && !hasSameColors(this.seen, shown)) {
      this.measured.colors = colorsOf(this.measured.survey);
      this.day = "";
    }
    this.seen = shown;
    this.relight(scene);
  }

  step(seconds: number): void {
    if (!this.shown.isFading) {
      this.sinceStep = 0;
      return;
    }
    this.sinceStep += Math.min(seconds, LONGEST_FRAME);
    if (!this.frames.isWaiting || this.sinceStep >= BETWEEN_STEPS) {
      this.shown.step(this.sinceStep);
      this.sinceStep = 0;
    }
    this.frames.ask();
  }

  dispose(): void {
    this.measured?.workers.stop();
    this.shown.clear();
    this.frames.stop();
  }

  private measure(root: Object3D, { roofs, stairs }: Shown["house"]): void {
    this.measured?.workers.stop();
    const survey = surveyHome(root, shaftsOf(stairs));
    const traced = recallHome(survey.shape);
    const known = { traced, before: traced ? null : recallOtherFurniture(survey.shape, roofs) };
    const workers = new LightWorkers(survey.shape, known, (light) => this.receive(survey, roofs, light));
    this.measured = { survey, workers, colors: colorsOf(survey) };
    this.isWaiting = false;
    this.day = "";
  }

  private relight(scene: Scene): void {
    if (!this.measured || this.isWaiting) {
      return;
    }
    const { name, ambient, sun, lamps } = daylightNow(scene);
    if (name === this.day) {
      return;
    }
    const { survey, workers, colors } = this.measured;
    const glows = glowsOf(survey, totalFromAbove(ambient).multiplyScalar(CEILING_GLOW));
    this.day = name;
    this.lamps = lamps;
    this.frames.noteChange();
    this.isWaiting = true;
    workers.ask({ kind: "day", sky: skyColors(ambient), sun, lamps, colors, glows });
  }

  private receive(survey: Survey, roofs: Roofs, { light, home }: Light): void {
    this.isWaiting = false;
    if (home) {
      rememberHome({ shape: survey.shape, traced: home, roofs });
      survey.charts = home.charts;
      showLampSheet(home.lampSheet);
      this.settleIn(survey);
    }
    this.shown.fadeTo(light, this.lamps);
    this.frames.ask();
  }

  private settleIn(survey: Survey): void {
    const before = this.shownIn ? chartsByPatch(this.shownIn) : new Map<Patch, Chart>();
    const places = [...chartsByPatch(survey)].map(([patch, to]) => ({ from: before.get(patch) ?? null, to }));
    this.shown.move(places);
    pointToAtlas(survey);
    this.shownIn = survey;
  }
}

function hasSameShape(one: Shown, other: Shown): boolean {
  return (
    one.house.levels === other.house.levels &&
    one.house.roofs === other.house.roofs &&
    one.furniture.pieces === other.furniture.pieces &&
    one.furniture.models === other.furniture.models &&
    haveSameShapes(one.flooring, other.flooring)
  );
}

function hasSameColors(one: Shown, other: Shown): boolean {
  return one.coats === other.coats && one.flooring === other.flooring;
}

function chartsByPatch(survey: Survey): Map<Patch, Chart> {
  return new Map(patchesWithCharts(survey).flatMap(({ patch, chart }) => (chart ? [[patch, chart]] : [])));
}
