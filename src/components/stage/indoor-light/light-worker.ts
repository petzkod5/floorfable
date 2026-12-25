import { LightSolver } from "./light-solver.ts";
import { orderSchema } from "./messages.ts";
import type { Answer, DayOrder, Order } from "./messages.ts";

let solver: LightSolver | null = null;
let day: DayOrder | null = null;
let hasSentCharts = false;

globalThis.addEventListener("message", ({ data }: MessageEvent<unknown>) => {
  take(orderSchema.parse(data));
  if (solver?.isComplete === true && day) {
    const light = solver.light(day);
    day = null;
    send({ kind: "light", light, charts: hasSentCharts ? null : solver.charts }, light.buffer);
    hasSentCharts = true;
  }
});

function take(order: Order): void {
  if (order.kind === "day") {
    day = order;
  } else if (order.kind === "seen") {
    solver?.take(order.part, order.seen);
  } else {
    solver = new LightSolver(order);
    const seen = solver.trace(order.part);
    if (order.part > 0) {
      send({ kind: "seen", part: order.part, seen }, seen.buffer);
    }
  }
}

function send(answer: Answer, transfer: ArrayBuffer): void {
  globalThis.postMessage(answer, { transfer: [transfer] });
}
