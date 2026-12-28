import type { ReactNode } from "react";

import type { Units } from "../../../lib/plan/units.ts";
import type { User } from "../../../lib/user.ts";
import { FablesList } from "../../fables/FablesList.tsx";
import { FloorPicker } from "../FloorPicker.tsx";
import { isSample, shownFloor } from "../home.ts";
import type { Saving } from "../saving/use-saving.ts";
import type { FableOpener } from "../use-fable-opener.ts";
import type { Homes } from "../use-homes.ts";
import { MenuStart } from "./MenuStart.tsx";
import { MenuView } from "./MenuView.tsx";
import { PlanView } from "./PlanView.tsx";
import { RoofView } from "./RoofView.tsx";
import type { HomeMenuControl } from "./use-home-menu.ts";
import type { Shelf } from "./use-shelf.ts";

export type HomeMenuProps = {
  user: User | null;
  homes: Homes;
  units: Units;
  saving: Saving;
  menu: HomeMenuControl;
  shelf: Shelf;
};

export function HomeMenu(props: HomeMenuProps & { opener: FableOpener }): ReactNode {
  const { user, homes, units, saving, menu, shelf, opener } = props;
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
  if (page === "fables" && user) {
    return (
      <MenuView title="Your Fables" onBack={goBack}>
        <FablesList saved={shelf} shownId={shelf.shownId} busy={progress !== null} onOpen={thenClose(opener.open)} />
        {!(isSample(home) && shelf.shownId === null) && (
          <button
            type="button"
            className="quiet sample-opener"
            disabled={progress !== null}
            onClick={thenClose(opener.openSample)}
          >
            Open the sample house
          </button>
        )}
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
    return <RoofPage homes={homes} menu={menu} />;
  }
  return (
    <MenuStart user={user} homes={homes} units={units} saving={saving} menu={menu} shelf={shelf} opener={opener} />
  );
}

function RoofPage({
  homes: { home, changeRoof },
  menu: { goBack, showOutside },
}: Pick<HomeMenuProps, "homes" | "menu">): ReactNode {
  return (
    <MenuView title="Roof" onBack={goBack}>
      <RoofView
        roof={home.roof}
        onChange={(roof) => {
          changeRoof(roof);
          showOutside(true);
        }}
      />
    </MenuView>
  );
}
