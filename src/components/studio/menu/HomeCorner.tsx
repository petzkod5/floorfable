import { useRef } from "react";
import type { ReactNode } from "react";

import type { Units } from "../../../lib/plan/units.ts";
import type { User } from "../../../lib/user.ts";
import { useSession } from "../../account/use-session.ts";
import { DockPanel } from "../dock/DockPanel.tsx";
import type { PanelName } from "../dock/use-open-panel.ts";
import type { Saving } from "../saving/use-saving.ts";
import { titleOf } from "../saving/work.ts";
import type { FableOpener } from "../use-fable-opener.ts";
import type { Homes } from "../use-homes.ts";
import { HomeButton } from "./HomeButton.tsx";
import { HomeMenu } from "./HomeMenu.tsx";
import { HomeStatus } from "./HomeStatus.tsx";
import type { HomeMenuControl } from "./use-home-menu.ts";
import { useShelf } from "./use-shelf.ts";

type HomeCornerProps = {
  user: User;
  homes: Homes;
  units: Units;
  saving: Saving;
  opener: FableOpener;
  menu: HomeMenuControl;
  openPanel: PanelName | null;
  isArriving: boolean;
};

export function HomeCorner(props: HomeCornerProps): ReactNode {
  const { user, homes, units, saving, opener, menu, openPanel, isArriving } = props;
  const button = useRef<HTMLButtonElement>(null);
  const { wasSignedOut } = useSession();
  const { isOpen } = menu;
  const { title } = homes.home;
  const shelf = useShelf(saving.autosave, { ownerId: user.id, title, menu });
  return (
    <div className={`home-corner ${homes.mode} ${isOpen ? "open" : ""} ${menu.showsOutside ? "outside" : ""}`}>
      <h1>
        <HomeButton
          ref={button}
          name={isArriving ? "Your home" : titleOf({ title })}
          menu={menu}
          autosave={saving.autosave}
        />
      </h1>
      <HomeStatus
        homes={homes}
        saving={saving}
        opener={opener}
        menu={menu}
        titles={shelf.titles}
        wasSignedOut={wasSignedOut}
        homeButton={button}
        offersUpload={!isArriving && openPanel === null}
      />
      <DockPanel name="home" label="Home menu" open={openPanel} toggle={button}>
        <HomeMenu
          user={wasSignedOut ? null : user}
          homes={homes}
          units={units}
          saving={saving}
          menu={menu}
          shelf={shelf}
          opener={opener}
        />
      </DockPanel>
    </div>
  );
}
