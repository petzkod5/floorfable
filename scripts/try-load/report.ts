import type { Arrival } from "./people.ts";

const A_SECOND = 1000;

export function reportArrivals(what: string, arrivals: PromiseSettledResult<Arrival>[]): void {
  const arrived = arrivals.flatMap((arrival) => (arrival.status === "fulfilled" ? [arrival.value] : []));
  console.info(`${what}: ${arrived.length} of ${arrivals.length} arrived.`);
  reportTimes(
    "  Uploading took",
    arrived.map(({ uploadedMs }) => uploadedMs),
  );
  reportTimes(
    "  Waiting took",
    arrived.map(({ waitedMs }) => waitedMs),
  );
  reportTimes(
    "  Waiting and reading took",
    arrived.map(({ tookMs }) => tookMs),
  );
  for (const arrival of arrivals) {
    if (arrival.status === "rejected") {
      console.info(`  Lost: ${String(arrival.reason)}`);
    }
  }
}

export function reportTimes(what: string, times: number[]): void {
  const sorted = times.toSorted((first, second) => first - second);
  const [half, most, all] = [0.5, 0.95, 1].map((share) => sorted[Math.ceil(sorted.length * share) - 1] ?? 0);
  console.info(`${what} ${inSeconds(half)} for half, ${inSeconds(most)} for 95 in 100, ${inSeconds(all)} at most.`);
}

function inSeconds(milliseconds = 0): string {
  return `${(milliseconds / A_SECOND).toFixed(2)} s`;
}
