import { clamp } from "../../../lib/plan/geometry.ts";
import { answerSchema } from "./messages.ts";
import type { DayOrder, HomeShape, KnownHome, Light, Order } from "./messages.ts";
import type { TracedHome } from "./traced-home.ts";

type Known = { traced: TracedHome | null; before: KnownHome | null };

const MOST_WORKERS = 6;
const LEFT_FOR_THE_VIEW = 2;

export class LightWorkers {
  private readonly stopped = new AbortController();
  private readonly home: HomeShape;
  private readonly parts: number;
  private readonly onLight: (light: Light) => void;
  private readonly solver: Worker;
  private readonly helpers: Worker[] = [];

  constructor(home: HomeShape, { traced, before }: Known, onLight: (light: Light) => void) {
    this.home = home;
    this.parts = traced ? 1 : clamp(navigator.hardwareConcurrency - LEFT_FOR_THE_VIEW, 1, MOST_WORKERS);
    this.onLight = onLight;
    this.solver = this.start(0, { traced, before });
    if (!traced && !before) {
      this.startHelpers();
    }
  }

  ask(day: DayOrder): void {
    give(this.solver, day);
  }

  private startHelpers(): void {
    for (let part = 1; part < this.parts; part++) {
      this.helpers.push(this.start(part, { traced: null, before: null }));
    }
  }

  private start(part: number, known: Known): Worker {
    const worker = startWorker(this.stopped.signal);
    const { signal } = this.stopped;
    worker.addEventListener("message", ({ data }: MessageEvent<unknown>) => this.take(worker, data), { signal });
    give(worker, { kind: "home", ...this.home, ...known, part, parts: this.parts });
    return worker;
  }

  private take(worker: Worker, data: unknown): void {
    const answer = answerSchema.parse(data);
    if (answer.kind === "light") {
      this.onLight(answer);
    } else if (answer.kind === "help") {
      this.startHelpers();
    } else {
      give(this.solver, answer, [answer.seen.buffer, answer.lamplit.buffer, answer.lampSheet.buffer]);
      worker.terminate();
    }
  }

  stop(): void {
    this.stopped.abort();
    for (const worker of [this.solver, ...this.helpers]) {
      worker.terminate();
    }
  }
}

function startWorker(stopped: AbortSignal): Worker {
  const worker = new Worker(new URL("light-worker.ts", import.meta.url), { type: "module" });
  worker.addEventListener(
    "error",
    ({ message }) => {
      console.warn("The rooms keep their even light, because their daylight couldn't be worked out.", message);
    },
    { signal: stopped },
  );
  return worker;
}

function give(worker: Worker, order: Order, transfer: Transferable[] = []): void {
  worker.postMessage(order, { transfer });
}
