import { useRef } from "react";
import type { ReactNode } from "react";

import type { Units } from "../../../lib/plan/units.ts";
import { useSession } from "../../account/use-session.ts";
import { ChevronIcon } from "../../Icons.tsx";
import { DockPanel } from "../dock/DockPanel.tsx";
import type { PanelName } from "../dock/use-open-panel.ts";
import type { HomeParts } from "../home-parts.ts";
import type { Shelf } from "../library/use-shelf.ts";
import { titleOf } from "../saving/work.ts";
import { LeaveWalk } from "../walk/LeaveWalk.tsx";
import { HomeButton } from "./HomeButton.tsx";
import { HomeMenu } from "./HomeMenu.tsx";
import { HomeStatus } from "./HomeStatus.tsx";

type HomeCornerProps = {
  parts: HomeParts;
  shelf: Shelf;
  units: Units;
  openPanel: PanelName | null;
  onLeave: () => void;
};

export function HomeCorner({ parts, shelf, units, openPanel, onLeave }: HomeCornerProps): ReactNode {
  const { homes, saving, opener, menu } = parts;
  const button = useRef<HTMLButtonElement>(null);
  const { wasSignedOut } = useSession();
  const { mode, home } = homes;
  const isWalk = mode === "walk";
  const name = opener.isArriving ? "Your home" : titleOf(home);
  return (
    <div className={`home-corner ${mode} ${menu.isOpen ? "open" : ""}`}>
      {isWalk && <LeaveWalk onLeave={() => homes.changeMode("model")} />}
      <div className="home-bar" hidden={isWalk}>
        <button type="button" className="to-library" onClick={onLeave}>
          <ChevronIcon />
          Fables
        </button>
        <h1>
          <HomeButton ref={button} name={name} menu={menu} autosave={saving.autosave} />
        </h1>
      </div>
      <HomeStatus
        parts={parts}
        titles={shelf.titles}
        wasSignedOut={wasSignedOut}
        returnFocusTo={button}
        onSeeFables={onLeave}
        offersUpload={!opener.isArriving && openPanel === null}
      />
      <DockPanel name="home" label="This home" open={openPanel} toggle={button}>
        <HomeMenu homes={homes} units={units} autosave={saving.autosave} menu={menu} shelf={shelf} />
      </DockPanel>
    </div>
  );
}
