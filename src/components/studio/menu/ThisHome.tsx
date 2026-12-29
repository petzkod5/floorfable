import type { ReactNode } from "react";

import { FloorsIcon, PlanIcon } from "../../Icons.tsx";
import { storeysToRead } from "../home.ts";
import type { Building, Home } from "../home.ts";
import type { HomeMenuProps } from "./HomeMenu.tsx";
import { HomeName } from "./HomeName.tsx";
import { MenuRow } from "./MenuRow.tsx";
import { SaveLine } from "./SaveLine.tsx";
import { warningsOf } from "./warnings-of.ts";

export function ThisHome({ homes, units, autosave, menu, shelf }: HomeMenuProps): ReactNode {
  const { home, building, progress, rename } = homes;
  return (
    <>
      <HomeName home={home} units={units} onRename={rename} />
      <SaveLine autosave={autosave} busy={progress !== null} shelf={shelf} />
      {building && (
        <MenuRow
          opens="floors"
          menu={menu}
          Icon={FloorsIcon}
          label="Choose floors"
          detail={describeFloors(building, home)}
        />
      )}
      <MenuRow opens="plan" menu={menu} Icon={PlanIcon} label="Plan picture" detail={describePlan(home)} />
    </>
  );
}

function describeFloors(building: Building, home: Home): string {
  const storeys = storeysToRead(building, home);
  const read = storeys.filter(({ floor }) => floor !== null).length;
  return `${read} of ${storeys.length} read in ${building.title}`;
}

function describePlan(home: Home): string {
  const count = warningsOf(home).length;
  const found = "With the walls, doors and windows marked";
  return count === 0 ? found : `${count} ${count === 1 ? "thing" : "things"} worth checking`;
}
