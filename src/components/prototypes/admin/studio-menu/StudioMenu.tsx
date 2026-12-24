import { useState } from "react";
import type { ReactNode } from "react";

import { ChevronIcon, LogoMark } from "../../../Icons.tsx";
import { useAdmin } from "../AdminWorld.tsx";
import { AccessPage } from "./AccessPage.tsx";
import { AdminStart } from "./AdminStart.tsx";
import { InvitesPage } from "./InvitesPage.tsx";
import { LogPage } from "./LogPage.tsx";
import { PeoplePage } from "./PeoplePage.tsx";
import { PersonPage } from "./PersonPage.tsx";
import { StudioStart } from "./StudioStart.tsx";
import styles from "./studio-menu.module.css";


export type MenuPlace = "studio" | "admin" | "access" | "invites" | "people" | "log" | { person: string };
export type GoTo = (place: MenuPlace) => void;

export function StudioMenu(): ReactNode {
  const { world } = useAdmin();
  const [place, setPlace] = useState<MenuPlace>("admin");
  return (
    <div className={`studio ${styles["studio"]}`}>
      <div className="home-corner">
        <h1>
          <button type="button" className="home-button" aria-expanded="true" onClick={() => setPlace("studio")}>
            <LogoMark size={28} />
            <span>Sample house</span>
            {!world.isSignInOn && <i className={styles["alarm"]}>Sign-in is off</i>}
            <ChevronIcon />
          </button>
        </h1>
        <div className="dock-panel home">
          <div className="panel-scroll">
            <Place place={place} goTo={setPlace} />
          </div>
        </div>
      </div>
    </div>
  );
}

function Place({ place, goTo }: { place: MenuPlace; goTo: GoTo }): ReactNode {
  if (typeof place === "object") {
    return <PersonPage id={place.person} goTo={goTo} />;
  }
  const places = {
    studio: <StudioStart goTo={goTo} />,
    admin: <AdminStart goTo={goTo} />,
    access: <AccessPage goTo={goTo} />,
    invites: <InvitesPage goTo={goTo} />,
    people: <PeoplePage goTo={goTo} />,
    log: <LogPage goTo={goTo} />,
  };
  return places[place];
}
