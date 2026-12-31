import { itemAt } from "../../../../lib/item-at.ts";
import type { Lamp } from "../../lamps.ts";

const MOST_IN_PRODUCT = 3;

export function fewerLamps(lamps: Lamp[]): Lamp[] {
  if (lamps.length <= MOST_IN_PRODUCT) {
    return lamps;
  }
  const pairs = lamps.flatMap((one, index) => lamps.slice(index + 1).map((other) => ({ one, other })));
  const nearest = itemAt(
    pairs.toSorted((first, second) => apart(first) - apart(second)),
    0,
  );
  const others = lamps.filter((lamp) => lamp !== nearest.one && lamp !== nearest.other);
  return fewerLamps([...others, joined(nearest)]);
}

function apart({ one, other }: { one: Lamp; other: Lamp }): number {
  return one.at.distanceTo(other.at);
}

function joined({ one, other }: { one: Lamp; other: Lamp }): Lamp {
  const brighter = one.strength >= other.strength ? one : other;
  return { ...brighter, strength: one.strength + other.strength };
}
