const ONE_MINUTE = 60_000;

let lost = 0;

export function countLost(events: number): void {
  if (lost === 0) {
    setTimeout(logLost, ONE_MINUTE).unref();
  }
  lost += events;
}

function logLost(): void {
  console.error(`Usage events lost in the last minute, because too many were waiting: ${lost}.`);
  lost = 0;
}
