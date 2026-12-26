const dayFormat = new Intl.DateTimeFormat(undefined, { dateStyle: "medium" });
const momentFormat = new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" });

export function describeSaved(savedAt: number): string {
  const day = dayFormat.format(savedAt);
  const isToday = day === dayFormat.format(Date.now());
  return `Saved ${isToday ? momentFormat.format(savedAt) : day}`;
}
