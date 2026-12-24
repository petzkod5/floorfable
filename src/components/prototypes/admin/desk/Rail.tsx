import type { ReactNode } from "react";

import { LogoMark } from "../../../Icons.tsx";
import { AccessChoice } from "../AccessChoice.tsx";
import { useAdmin } from "../AdminWorld.tsx";
import { turnSignInOn } from "../changes.ts";
import { askToTurnSignInOff, countStaying } from "../emergency.ts";
import { mayRunAccess, stateOf } from "../rules.ts";
import { ACCOUNT_MEANINGS } from "../words.ts";
import type { Section } from "./Desk.tsx";
import styles from "./rail.module.css";

type RailProps = { section: Section; onGo: (section: Section) => void };

export function Rail({ section, onGo }: RailProps): ReactNode {
  const { world, me, apply, ask } = useAdmin();
  const { isSignInOn, newAccounts, invites, people, log } = world;
  const waiting = invites.filter((invite) => stateOf(world, invite) === "waiting").length;
  const sections = [
    { key: "people", label: "People", amount: people.length },
    { key: "invites", label: "Invites", amount: waiting },
    { key: "log", label: "Audit log", amount: log.length },
  ] as const;

  return (
    <aside className={styles["rail"]}>
      <p className={styles["brand"]}>
        <LogoMark size={26} /> Admin
      </p>
      <nav aria-label="Admin">
        {sections.map(({ key, label, amount }) => (
          <button key={key} type="button" aria-current={section === key ? "page" : undefined} onClick={() => onGo(key)}>
            {label} <span>{amount}</span>
          </button>
        ))}
      </nav>
      <section className={styles["access"]} data-off={!isSignInOn || undefined}>
        <h2>New accounts</h2>
        <AccessChoice className={styles["choice"]} />
        <p>{ACCOUNT_MEANINGS[newAccounts]}</p>
        <h2>Sign-in</h2>
        <button
          type="button"
          role="switch"
          className={styles["power"]}
          aria-checked={isSignInOn}
          disabled={!mayRunAccess(me)}
          onClick={() => (isSignInOn ? ask(askToTurnSignInOff(world)) : apply(turnSignInOn()))}
        >
          {isSignInOn ? "On" : "Off"}
        </button>
        <p>{isSignInOn ? "Turn off in an emergency." : `Only ${countStaying(world)} get in.`}</p>
      </section>
    </aside>
  );
}
