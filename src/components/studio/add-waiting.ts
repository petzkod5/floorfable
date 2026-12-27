import type { WaitingHome } from "../../lib/readings.ts";
import type { HomeEdit } from "./home-history.ts";
import { isDrawnIn, withFloor } from "./home.ts";
import type { Home, HomeFloor } from "./home.ts";
import { putReadingIn } from "./late-answers.ts";
import { nameFloors } from "./readings/waiting-cards.ts";

export function addingWaiting({ again }: Pick<WaitingHome, "again">, floors: HomeFloor[]): HomeEdit {
  const [first] = floors;
  return {
    words: again ? "read the plan again" : `added ${nameFloors(floors)}`,
    storey: again && first ? first.storey : null,
    apply: (now) => {
      let home = now;
      for (const floor of floors) {
        home = again ? replaceFloor(home, floor) : addFloor(home, floor);
      }
      return home;
    },
  };
}

function addFloor(home: Home, floor: HomeFloor): Home {
  return home.floors.some((one) => isDrawnIn(one, floor.picture)) ? home : withFloor(home, floor);
}

function replaceFloor(home: Home, floor: HomeFloor): Home {
  const old =
    home.floors.find((one) => isDrawnIn(one, floor.picture)) ??
    home.floors.find(({ storey, picture }) => storey === floor.storey && "builtIn" in picture);
  return old ? putReadingIn(home, old.picture, floor) : withFloor(home, floor);
}
