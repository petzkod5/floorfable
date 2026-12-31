export function sumOf<Item>(items: Iterable<Item>, valueOf: (item: Item) => number): number {
  let sum = 0;
  for (const item of items) {
    sum += valueOf(item);
  }
  return sum;
}

export function rangeOf(values: Iterable<number>): { from: number; to: number } {
  let [from, to] = [Infinity, -Infinity];
  for (const value of values) {
    from = Math.min(from, value);
    to = Math.max(to, value);
  }
  return { from, to };
}

export function itemWithMost<Item>(items: Iterable<Item>, valueOf: (item: Item) => number): Item {
  let best: { item: Item; value: number } | null = null;
  for (const item of items) {
    const value = valueOf(item);
    if (best === null || value > best.value) {
      best = { item, value };
    }
  }
  if (best === null) {
    throw new RangeError("There is nothing to choose from.");
  }
  return best.item;
}
