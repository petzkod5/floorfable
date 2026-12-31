import type { ReactNode } from "react";

import type { Units } from "../../../lib/plan/units.ts";
import { FloorPicker } from "../FloorPicker.tsx";
import { shownFloor } from "../home.ts";
import type { Shelf } from "../library/use-shelf.ts";
import type { Autosave } from "../saving/autosave.ts";
import type { Work } from "../saving/work.ts";
import type { Homes } from "../use-homes.ts";
import { MenuView } from "./MenuView.tsx";
import { PlanView } from "./PlanView.tsx";
import { ThisHome } from "./ThisHome.tsx";
import type { HomeMenuControl } from "./use-home-menu.ts";

export type HomeMenuProps = {
  homes: Homes;
  units: Units;
  autosave: Autosave<Work>;
  menu: HomeMenuControl;
  shelf: Shelf;
};

export function HomeMenu({ homes, units, autosave, menu, shelf }: HomeMenuProps): ReactNode {
  const { page, close, goBack } = menu;
  const { home, building, progress, pick, readAll, readAgain } = homes;

  function thenClose<Input>(job: (input: Input) => void): (input: Input) => void {
    return (input) => {
      job(input);
      close();
    };
  }

  if (page === "floors" && building) {
    return (
      <MenuView title={`Floors in ${building.title}`} onBack={goBack}>
        <FloorPicker building={building} home={home} progress={progress} onPick={pick} onReadAll={thenClose(readAll)} />
      </MenuView>
    );
  }
  if (page === "plan") {
    return (
      <MenuView title={shownFloor(home).name} onBack={goBack}>
        <PlanView home={home} busy={progress !== null} onReadAgain={thenClose(readAgain)} />
      </MenuView>
    );
  }
  return <ThisHome homes={homes} units={units} autosave={autosave} menu={menu} shelf={shelf} />;
}
