import type { ReactNode } from "react";

import { AccessChoice } from "../AccessChoice.tsx";
import { useAdmin } from "../AdminWorld.tsx";
import { turnSignInOn } from "../changes.ts";
import { askToTurnSignInOff, countStaying } from "../emergency.ts";
import { mayRunAccess } from "../rules.ts";
import { ACCOUNT_MEANINGS } from "../words.ts";
import type { NewAccounts } from "../world.ts";
import { DoorDrawing } from "./DoorDrawing.tsx";
import styles from "./doorway.module.css";

const STATEMENTS: Record<NewAccounts, string> = {
  open: "The door is open",
  invited: "Invited people can come in",
  closed: "Nobody new can come in",
};

export function Doorway(): ReactNode {
  const { world, me, apply, ask } = useAdmin();
  const { isSignInOn, newAccounts } = world;
  return (
    <section className={styles["doorway"]}>
      <DoorDrawing newAccounts={newAccounts} isBarred={!isSignInOn} />
      <div className={styles["words"]}>
        <h1>{isSignInOn ? STATEMENTS[newAccounts] : "Sign-in is off"}</h1>
        <p>
          {isSignInOn
            ? ACCOUNT_MEANINGS[newAccounts]
            : `Everyone was signed out. Only ${countStaying(world)} get in, and nobody new can join.`}
        </p>
        <AccessChoice className={styles["choice"]} />
        {mayRunAccess(me) ? (
          <button
            type="button"
            className={isSignInOn ? styles["emergency"] : styles["restore"]}
            onClick={() => (isSignInOn ? ask(askToTurnSignInOff(world)) : apply(turnSignInOn()))}
          >
            {isSignInOn ? "Emergency: turn sign-in off" : "Turn sign-in back on"}
          </button>
        ) : (
          <p>Only a super admin can change this.</p>
        )}
      </div>
    </section>
  );
}
