import type { FloorChanges } from "../lib/fable.ts";

type StoredFloor = { position: number; storey: number };
type ChangedFloor = { position: number; change: FloorChanges };

export function matchFloors(stored: StoredFloor[], changes: FloorChanges[]): ChangedFloor[] | null {
  const [main, ...others] = stored;
  const mainChange = changes.find(({ storey }) => storey === main?.storey);
  const otherChanges = changes.filter((change) => change !== mainChange);
  if (!otherChanges.every(({ storey }) => others.some((floor) => floor.storey === storey))) {
    return null;
  }
  return stored.flatMap(({ position, storey }, index) => {
    const change = index === 0 ? mainChange : otherChanges.find((other) => other.storey === storey);
    return change ? [{ position, change }] : [];
  });
}
