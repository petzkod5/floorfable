const AT_ONCE = 8;

export async function inParallel<Item>(items: Iterable<Item>, work: (item: Item) => Promise<void>): Promise<void> {
  const waiting = [...items].values();
  await Promise.all(Array.from({ length: AT_ONCE }, async () => Array.fromAsync(waiting, work)));
}
