import type { ReactNode } from "react";

import { MenuView } from "../../../studio/menu/MenuView.tsx";
import { ActionButtons } from "../ActionButtons.tsx";
import { actionsForInvite } from "../actions.ts";
import { useAdmin } from "../AdminWorld.tsx";
import { CopyLink } from "../CopyLink.tsx";
import { stateOf } from "../rules.ts";
import { describeInvite } from "../words.ts";
import type { GoTo } from "./StudioMenu.tsx";
import styles from "./studio-menu.module.css";

export function InvitesPage({ goTo }: { goTo: GoTo }): ReactNode {
  const { world } = useAdmin();
  return (
    <MenuView title="Invites" onBack={() => goTo("admin")}>
      <ul className={styles["items"]}>
        {world.invites.map((invite) => (
          <li key={invite.id}>
            {invite.email}
            <small>{describeInvite(world, invite)}</small>
            <div className={styles["actions"]}>
              <ActionButtons actions={actionsForInvite(world, invite)} />
              {stateOf(world, invite) === "waiting" && <CopyLink to={invite.email} />}
            </div>
          </li>
        ))}
      </ul>
    </MenuView>
  );
}
