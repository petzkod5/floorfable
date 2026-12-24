import { useId } from "react";
import type { ReactNode } from "react";

import { ChevronIcon } from "../../../Icons.tsx";
import { ActionButtons } from "../ActionButtons.tsx";
import type { Action } from "../actions.ts";
import styles from "./guests.module.css";

type GuestRowProps = {
  email: string;
  isInvite: boolean;
  tag: string | null;
  status: string;
  actions: Action[];
  isOpen: boolean;
  onToggle: () => void;
  children: ReactNode;
};

export function GuestRow(props: GuestRowProps): ReactNode {
  const { email, isInvite, tag, status, actions, isOpen, onToggle, children } = props;
  const id = useId();
  return (
    <li>
      <button type="button" className={styles["row"]} aria-expanded={isOpen} aria-controls={id} onClick={onToggle}>
        <span className={styles[isInvite ? "outline" : "letter"]} aria-hidden="true">
          {email.charAt(0).toUpperCase()}
        </span>
        <span className={styles["who"]}>
          {email}
          {tag !== null && <small data-blocked={tag === "Blocked" || undefined}>{tag}</small>}
        </span>
        <span className={styles["status"]}>{status}</span>
        <ChevronIcon />
      </button>
      {isOpen && (
        <div id={id} className={styles["details"]}>
          {children}
          <div className={styles["actions"]}>
            <ActionButtons actions={actions} />
          </div>
        </div>
      )}
    </li>
  );
}
