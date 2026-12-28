type Limit = { most: number; name: string; skip?: number };

export function keepSome<Item>(items: Item[], { most, name, skip = 0 }: Limit): { kept: Item[]; leftOut: string[] } {
  const kept = items.slice(skip, skip + most);
  const after = items.length - skip - kept.length;
  const before = Math.min(skip, items.length);
  return {
    kept,
    leftOut: [
      ...(before > 0 ? [`The first ${before} ${name}, as asked.`] : []),
      ...(after > 0 ? [`${after} more ${name}.`] : []),
    ],
  };
}
