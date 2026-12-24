import type { ReactNode } from "react";

import { MAX_FABLES } from "../../../lib/fable.ts";
import { SaveFable } from "../../fables/SaveFable.tsx";
import { FablesIcon, FloorsIcon, PlanIcon, RoofIcon } from "../../Icons.tsx";
import { storeysToRead } from "../home.ts";
import type { Building, Home } from "../home.ts";
import { AccountRow } from "./AccountRow.tsx";
import { describeRoof } from "./describe-roof.ts";
import type { HomeMenuProps, MenuFables } from "./HomeMenu.tsx";
import { HomeName } from "./HomeName.tsx";
import { MenuRow } from "./MenuRow.tsx";
import { UploadRow } from "./UploadRow.tsx";
import { VisitorNote } from "./VisitorNote.tsx";
import { warningsOf } from "./warnings-of.ts";

export function MenuStart({ user, homes, units, menu, fables }: HomeMenuProps): ReactNode {
  const { home, building, progress, upload, changeDetails } = homes;
  const isBusy = progress !== null;
  return (
    <>
      <section className="menu-section" aria-label="This home">
        <HomeName home={home} units={units} onRename={(title) => changeDetails(home.id, { title })} />
        {user && <SaveFable title={home.title} isSaved={fables.shownId !== null} saved={fables} busy={isBusy} />}
      </section>
      <section className="menu-section" aria-label="Plans and Fables">
        {building && (
          <MenuRow
            opens="floors"
            menu={menu}
            Icon={FloorsIcon}
            label="Choose floors"
            detail={describeFloors(building, home)}
          />
        )}
        {user && (
          <UploadRow
            busy={isBusy}
            onFile={(file) => {
              upload(file);
              menu.close();
            }}
          />
        )}
        {user && (
          <MenuRow opens="fables" menu={menu} Icon={FablesIcon} label="Your Fables" detail={describeFables(fables)} />
        )}
        <MenuRow opens="plan" menu={menu} Icon={PlanIcon} label="Plan picture" detail={describePlan(home)} />
        <MenuRow opens="roof" menu={menu} Icon={RoofIcon} label="Roof" detail={describeRoof(home.roof)} />
      </section>
      <section className="menu-section" aria-label="Account">
        {user ? <AccountRow user={user} /> : <VisitorNote />}
      </section>
    </>
  );
}

function describeFloors(building: Building, home: Home): string {
  const storeys = storeysToRead(building, home);
  const read = storeys.filter(({ floor }) => floor !== null).length;
  return `${read} of ${storeys.length} read in ${building.title}`;
}

function describeFables({ status, fables }: MenuFables): string {
  if (status === "ready") {
    return fables.length === 0 ? "Nothing saved yet" : `${fables.length} of ${MAX_FABLES} used`;
  }
  return status === "loading" ? "Loading…" : "Couldn't be loaded";
}

function describePlan(home: Home): string {
  const count = warningsOf(home).length;
  const found = "With the walls, doors and windows found";
  return count === 0 ? found : `${count} ${count === 1 ? "thing" : "things"} worth checking`;
}
