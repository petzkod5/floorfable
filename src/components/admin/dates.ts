const dayFormat = new Intl.DateTimeFormat(undefined, { dateStyle: "medium" });
const momentFormat = new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" });

export function describeDay(at: number): string {
  return dayFormat.format(at);
}

export function describeMoment(at: number): string {
  return momentFormat.format(at);
}
