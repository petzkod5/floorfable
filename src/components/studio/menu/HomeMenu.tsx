import type { ReactNode } from "react";

import type { Units } from "../../../lib/plan/units.ts";
import type { User } from "../../../lib/user.ts";
import { FablesList } from "../../fables/FablesList.tsx";
import type { SavedFables } from "../../fables/use-saved-fables.ts";
import { FloorPicker } from "../FloorPicker.tsx";
import { shownFloor } from "../home.ts";
import type { Homes } from "../use-homes.ts";
import { MenuStart } from "./MenuStart.tsx";
import { MenuView } from "./MenuView.tsx";
import { PlanView } from "./PlanView.tsx";
import { RoofView } from "./RoofView.tsx";
import type { HomeMenuControl } from "./use-home-menu.ts";

export type MenuFables = SavedFables & { shownId: string | null; open: (id: string) => void };
export type HomeMenuProps = {
  user: User | null;
  homes: Homes;
  units: Units;
  menu: HomeMenuControl;
  fables: MenuFables;
};

export function HomeMenu({ user, homes, units, menu, fables }: HomeMenuProps): ReactNode {
  const { page, close, goBack } = menu;
  const { home, building, progress, pick, readAll, readAgain, changeRoof } = homes;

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
  if (page === "fables" && user) {
    return (
      <MenuView title="Your Fables" onBack={goBack}>
        <FablesList saved={fables} shownId={fables.shownId} busy={progress !== null} onOpen={thenClose(fables.open)} />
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
  if (page === "roof") {
    return (
      <MenuView title="Roof" onBack={goBack}>
        <RoofView roof={home.roof} onChange={changeRoof} />
      </MenuView>
    );
  }
  return <MenuStart user={user} homes={homes} units={units} menu={menu} fables={fables} />;
}
