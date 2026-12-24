import type { ReactNode } from "react";

import { FablesIcon, PlanIcon, RoofIcon, SettingsIcon } from "../../../Icons.tsx";
import { useAdmin } from "../AdminWorld.tsx";
import { summarize } from "./AdminStart.tsx";
import { Row } from "./Row.tsx";
import type { GoTo } from "./StudioMenu.tsx";

export function StudioStart({ goTo }: { goTo: GoTo }): ReactNode {
  const { world, me } = useAdmin();
  return (
    <>
      <section className="menu-section">
        <Row icon={<FablesIcon />} label="Your Fables" detail="12 of 50 used" onOpen={() => goTo("studio")} />
        <Row icon={<PlanIcon />} label="Plan picture" detail="With the walls found" onOpen={() => goTo("studio")} />
        <Row icon={<RoofIcon />} label="Roof" detail="Gable, 7:12" onOpen={() => goTo("studio")} />
      </section>
      <section className="menu-section">
        <Row icon={<SettingsIcon />} label="Admin" detail={summarize(world)} onOpen={() => goTo("admin")} />
      </section>
      <section className="menu-section">
        <div className="account-row">
          <span className="avatar" aria-hidden="true">
            {me.email.charAt(0).toUpperCase()}
          </span>
          <p>
            <small>Signed in as</small>
            {me.email}
          </p>
        </div>
      </section>
    </>
  );
}
