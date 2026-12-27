import { asReadFloor } from "../../lib/home/read-floors.ts";
import type { WaitingHome } from "../../lib/readings.ts";
import type { HomeEdit } from "./home-history.ts";
import { isDrawnIn } from "./home.ts";
import type { Home, HomeFloor } from "./home.ts";
import { nameFloors } from "./readings/waiting-cards.ts";

export function addingWaiting(home: Home, { again }: Pick<WaitingHome, "again">, floors: HomeFloor[]): HomeEdit {
  const [first] = floors;
  const old = again && first ? findReplaced(home, first) : undefined;
  return first && old
    ? { name: "replace-reading", input: { picture: old.picture, reading: asReadFloor(first) } }
    : {
        name: "add-read-floors",
        input: { floors: floors.map((floor) => asReadFloor(floor)) },
        words: again ? "read the plan again" : `added ${nameFloors(floors)}`,
      };
}

function findReplaced(home: Home, floor: HomeFloor): HomeFloor | undefined {
  return (
    home.floors.find((one) => isDrawnIn(one, floor.picture)) ??
    home.floors.find(({ storey, picture }) => storey === floor.storey && "builtIn" in picture)
  );
}
