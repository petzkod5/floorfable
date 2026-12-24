import type { ReactNode } from "react";

import { FablesIcon, RoomsIcon, SettingsIcon, UploadIcon } from "../../../Icons.tsx";
import { MenuView } from "../../../studio/menu/MenuView.tsx";
import { useAdmin } from "../AdminWorld.tsx";
import { countWaiting } from "../emergency.ts";
import { InviteForm } from "../InviteForm.tsx";
import { stateOf } from "../rules.ts";
import { ACCOUNT_CHOICES, count } from "../words.ts";
import type { World } from "../world.ts";
import { Row } from "./Row.tsx";
import type { GoTo } from "./StudioMenu.tsx";

export function AdminStart({ goTo }: { goTo: GoTo }): ReactNode {
  const { world } = useAdmin();
  return (
    <MenuView title="Admin" onBack={() => goTo("studio")}>
      <section className="menu-section">
        <InviteForm />
      </section>
      <section className="menu-section">
        <Row
          icon={<SettingsIcon />}
          label="Who can get in"
          detail={summarize(world)}
          onOpen={() => goTo("access")}
        />
        <Row icon={<UploadIcon />} label="Invites" detail={countWaiting(waiting(world))} onOpen={() => goTo("invites")} />
        <Row
          icon={<FablesIcon />}
          label="People"
          detail={count(world.people.length, "account")}
          onOpen={() => goTo("people")}
        />
        <Row
          icon={<RoomsIcon />}
          label="Audit log"
          detail={count(world.log.length, "action")}
          onOpen={() => goTo("log")}
        />
      </section>
    </MenuView>
  );
}

export function summarize(world: World): string {
  return world.isSignInOn ? ACCOUNT_CHOICES[world.newAccounts] : "Sign-in is off";
}

function waiting(world: World): number {
  return world.invites.filter((invite) => stateOf(world, invite) === "waiting").length;
}
