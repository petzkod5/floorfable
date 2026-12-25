import { LightSolver } from "./light-solver.ts";
import { orderSchema } from "./messages.ts";
import type { Answer, DayOrder, Order } from "./messages.ts";

let solver: LightSolver | null = null;
let day: DayOrder | null = null;
let hasSentHome = false;

globalThis.addEventListener("message", ({ data }: MessageEvent<unknown>) => {
  take(orderSchema.parse(data));
  if (solver?.isComplete === true && day) {
    const light = solver.light(day);
    day = null;
    send(
      { kind: "light", light, home: hasSentHome ? null : { charts: solver.charts, lampSheet: solver.lampSheet } },
      light.buffer,
    );
    hasSentHome = true;
  }
});

function take(order: Order): void {
  if (order.kind === "day") {
    day = order;
  } else if (order.kind === "seen") {
    solver?.take(order.part, order);
  } else {
    solver = new LightSolver(order);
    const traced = solver.trace(order.part);
    if (order.part > 0) {
      send(
        { kind: "seen", part: order.part, ...traced },
        traced.seen.buffer,
        traced.lamplit.buffer,
        traced.lampSheet.buffer,
      );
    }
  }
}

function send(answer: Answer, ...transfer: ArrayBuffer[]): void {
  globalThis.postMessage(answer, { transfer });
}
