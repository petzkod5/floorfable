import type { ReactNode } from "react";

import { MenuView } from "../../../studio/menu/MenuView.tsx";
import { AccessChoice } from "../AccessChoice.tsx";
import { useAdmin } from "../AdminWorld.tsx";
import { turnSignInOn } from "../changes.ts";
import { askToTurnSignInOff, countStaying } from "../emergency.ts";
import { mayRunAccess } from "../rules.ts";
import { ACCOUNT_MEANINGS } from "../words.ts";
import type { GoTo } from "./StudioMenu.tsx";
import styles from "./studio-menu.module.css";

export function AccessPage({ goTo }: { goTo: GoTo }): ReactNode {
  const { world, me, apply, ask } = useAdmin();
  const { isSignInOn, newAccounts } = world;
  return (
    <MenuView title="Who can get in" onBack={() => goTo("admin")}>
      <section className="menu-section">
        <p>New accounts</p>
        <AccessChoice className={`switch ${styles["choice"]}`} />
        <p className="setting-note">{ACCOUNT_MEANINGS[newAccounts]}</p>
      </section>
      <section className="menu-section">
        <button
          type="button"
          role="switch"
          className="sun-toggle"
          aria-checked={isSignInOn}
          disabled={!mayRunAccess(me)}
          onClick={() => (isSignInOn ? ask(askToTurnSignInOff(world)) : apply(turnSignInOn()))}
        >
          Sign-in
        </button>
        <p className="setting-note">
          {isSignInOn
            ? "Turn this off in an emergency. It signs everyone out except the people you chose."
            : `Everyone was signed out. Only ${countStaying(world)} get in.`}
        </p>
      </section>
      {!mayRunAccess(me) && <p className="menu-message">Only a super admin can change these.</p>}
    </MenuView>
  );
}
