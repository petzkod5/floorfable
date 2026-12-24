import Link from "next/link";
import type { ReactNode } from "react";

import { AccessChoice } from "../AccessChoice.tsx";
import { useAdmin } from "../AdminWorld.tsx";
import { turnSignInOff, turnSignInOn, waitHours } from "../changes.ts";
import { writeInviteEmail } from "../invite-email.ts";
import type { VariantKey } from "../variants.ts";
import styles from "./door-controls.module.css";
import { answerVisitor } from "./visitors.ts";
import type { Visitor } from "./visitors.ts";

type DoorControlsProps = {
  variant: VariantKey;
  visitors: Visitor[];
  visitor: Visitor;
  onChoose: (id: string) => void;
};

export function DoorControls({ variant, visitors, visitor, onChoose }: DoorControlsProps): ReactNode {
  const { world, apply } = useAdmin();
  const email = writeInviteEmail(visitor.email);
  return (
    <aside className={styles["controls"]} aria-label="Prototype">
      <Link href={`/prototypes/admin?variant=${variant}`}>← Back to the panel</Link>
      <label>
        Who is at the door?
        <select value={visitor.id} onChange={(event) => onChoose(event.target.value)}>
          {visitors.map(({ id, label }) => (
            <option key={id} value={id}>
              {label}
            </option>
          ))}
        </select>
      </label>
      <p>
        The rules say: <strong>{answerVisitor(world, visitor).replace("-", " ")}</strong>
      </p>
      <AccessChoice className={styles["choice"]} />
      <div className={styles["choice"]}>
        <button type="button" onClick={() => apply(world.isSignInOn ? turnSignInOff() : turnSignInOn())}>
          Turn sign-in {world.isSignInOn ? "off" : "on"}
        </button>
        <button type="button" onClick={() => apply(waitHours(6))}>
          +6 hours
        </button>
      </div>
      {visitor.invite && (
        <details>
          <summary>The email they got</summary>
          <strong>{email.subject}</strong>
          <pre>{email.text}</pre>
        </details>
      )}
    </aside>
  );
}
