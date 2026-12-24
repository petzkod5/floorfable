import { useRef } from "react";
import type { ReactNode } from "react";

import type { FableSettings } from "../../../lib/fable.ts";
import type { User } from "../../../lib/user.ts";
import { useSession } from "../../account/use-session.ts";
import { useSavedFables } from "../../fables/use-saved-fables.ts";
import { ChevronIcon, LogoMark } from "../../Icons.tsx";
import { DockPanel } from "../dock/DockPanel.tsx";
import { panelId } from "../dock/use-open-panel.ts";
import type { PanelName } from "../dock/use-open-panel.ts";
import { useFables } from "../use-fables.ts";
import type { Homes } from "../use-homes.ts";
import { HomeMenu } from "./HomeMenu.tsx";
import { HomeStatus } from "./HomeStatus.tsx";
import type { HomeMenuControl } from "./use-home-menu.ts";

type HomeCornerProps = {
  user: User;
  homes: Homes;
  settings: FableSettings;
  menu: HomeMenuControl;
  openPanel: PanelName | null;
  onRestore: (settings: FableSettings) => void;
};

export function HomeCorner({ user, homes, settings, menu, openPanel, onRestore }: HomeCornerProps): ReactNode {
  const button = useRef<HTMLButtonElement>(null);
  const { wasSignedOut, noteSignedOut } = useSession();
  const { shownId, save, open, forget } = useFables({ user, homes, settings, onRestore });
  const saved = useSavedFables({ ownerId: user.id, onSave: save, onDeleted: forget, onSignedOut: noteSignedOut });
  const { isOpen, toggle, offerFloors } = menu;
  const name = homes.home.title.trim() || "Home without a name";
  return (
    <div className={`home-corner ${homes.mode} ${isOpen ? "open" : ""}`}>
      <h1>
        <button
          ref={button}
          type="button"
          className="home-button"
          aria-label={`${name}, home menu`}
          aria-expanded={isOpen}
          aria-controls={panelId("home")}
          onClick={toggle}
        >
          <LogoMark size={28} />
          <span>{name}</span>
          <ChevronIcon />
        </button>
      </h1>
      <HomeStatus homes={homes} wasSignedOut={wasSignedOut} isMenuOpen={isOpen} onSeeFloors={offerFloors} />
      <DockPanel name="home" label="Home menu" open={openPanel} toggle={button}>
        <HomeMenu
          user={wasSignedOut ? null : user}
          homes={homes}
          units={settings.units}
          menu={menu}
          fables={{ ...saved, shownId, open }}
        />
      </DockPanel>
    </div>
  );
}
