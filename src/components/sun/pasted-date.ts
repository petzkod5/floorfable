const YEAR_FIRST = ["year", "month", "day"];

export function pastedDate(text: string): string | null {
  const numbers = text.match(/\d+/gu) ?? [];
  if (numbers.length !== YEAR_FIRST.length) {
    return null;
  }
  const order = numbers[0]?.length === 4 ? YEAR_FIRST : usualOrder();
  const read = (part: string, length: number): string => numbers[order.indexOf(part)]?.padStart(length, "0") ?? "";
  const date = `${read("year", 4)}-${read("month", 2)}-${read("day", 2)}`;
  return isRealDate(date) ? date : null;
}

function usualOrder(): string[] {
  const parts = new Intl.DateTimeFormat(navigator.language).formatToParts();
  return parts.map(({ type }) => type).filter((type) => YEAR_FIRST.includes(type));
}

function isRealDate(date: string): boolean {
  const time = Date.parse(`${date}T00:00:00Z`);
  return !Number.isNaN(time) && new Date(time).toISOString().startsWith(date);
}
