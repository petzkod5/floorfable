import { clamp } from "../../../lib/plan/geometry.ts";
import { answerSchema } from "./messages.ts";
import type { DayOrder, HomeShape, Light, Order } from "./messages.ts";
import type { TracedHome } from "./traced-home.ts";

const MOST_WORKERS = 6;
const LEFT_FOR_THE_VIEW = 2;

export class LightWorkers {
  private readonly stopped = new AbortController();
  private readonly solver = startWorker(this.stopped.signal);
  private readonly helpers: Worker[];

  constructor(home: HomeShape, traced: TracedHome | null, onLight: (light: Light) => void) {
    const parts = traced ? 1 : clamp(navigator.hardwareConcurrency - LEFT_FOR_THE_VIEW, 1, MOST_WORKERS);
    this.helpers = Array.from({ length: parts - 1 }, () => startWorker(this.stopped.signal));
    for (const [part, worker] of [this.solver, ...this.helpers].entries()) {
      worker.addEventListener("message", ({ data }: MessageEvent<unknown>) => {
        const answer = answerSchema.parse(data);
        if (answer.kind === "light") {
          onLight(answer);
        } else {
          give(this.solver, answer, [answer.seen.buffer, answer.lamplit.buffer, answer.lampSheet.buffer]);
          worker.terminate();
        }
      });
      give(worker, { ...home, traced, part, parts });
    }
  }

  ask(day: DayOrder): void {
    give(this.solver, day);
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
