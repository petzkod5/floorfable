import type { ReactNode } from "react";

import { MAX_FABLES } from "../../../lib/fable.ts";
import { FablesIcon, FloorsIcon, PlanIcon, RoofIcon } from "../../Icons.tsx";
import { storeysToRead } from "../home.ts";
import type { Building, Home } from "../home.ts";
import { AccountRow } from "./AccountRow.tsx";
import { AdminRow } from "./AdminRow.tsx";
import { describeRoof } from "./describe-roof.ts";
import type { HomeMenuProps } from "./HomeMenu.tsx";
import { HomeName } from "./HomeName.tsx";
import { MenuRow } from "./MenuRow.tsx";
import { SaveLine } from "./SaveLine.tsx";
import { UploadRow } from "./UploadRow.tsx";
import type { Shelf } from "./use-shelf.ts";
import { VisitorNote } from "./VisitorNote.tsx";
import { warningsOf } from "./warnings-of.ts";

export function MenuStart({ user, homes, units, saving, menu, shelf }: HomeMenuProps): ReactNode {
  const { home, building, progress, upload, rename, cancel } = homes;
  const isBusy = progress !== null;
  return (
    <>
      <section className="menu-section" aria-label="This home">
        <HomeName home={home} units={units} onRename={rename} />
        {user && <SaveLine autosave={saving.autosave} busy={isBusy} isFull={shelf.isFull} />}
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
              upload([file]);
              menu.close();
            }}
          />
        )}
        {user && (
          <MenuRow opens="fables" menu={menu} Icon={FablesIcon} label="Your Fables" detail={describeFables(shelf)} />
        )}
        <MenuRow opens="plan" menu={menu} Icon={PlanIcon} label="Plan picture" detail={describePlan(home)} />
        <MenuRow opens="roof" menu={menu} Icon={RoofIcon} label="Roof" detail={describeRoof(home.roof)} />
      </section>
      <section className="menu-section" aria-label="Account">
        {user && <AdminRow role={user.role} />}
        {user ? <AccountRow user={user} saving={saving} onSignOut={cancel} /> : <VisitorNote />}
      </section>
    </>
  );
}

function describeFloors(building: Building, home: Home): string {
  const storeys = storeysToRead(building, home);
  const read = storeys.filter(({ floor }) => floor !== null).length;
  return `${read} of ${storeys.length} read in ${building.title}`;
}

function describeFables({ status, fables }: Shelf): string {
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
