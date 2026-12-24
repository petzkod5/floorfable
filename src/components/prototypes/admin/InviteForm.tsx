import { useId } from "react";
import type { ReactNode } from "react";

import { useAdmin } from "./AdminWorld.tsx";
import { CopyLink } from "./CopyLink.tsx";
import styles from "./invite-form.module.css";
import { useInviteForm } from "./use-invite-form.ts";

export function InviteForm(): ReactNode {
  const { world } = useAdmin();
  const { email, problem, sentTo, type, send } = useInviteForm();
  const id = useId();
  const isClosed = world.newAccounts === "closed" || !world.isSignInOn;
  return (
    <form
      noValidate
      className={styles["form"]}
      onSubmit={(event) => {
        event.preventDefault();
        send();
      }}
    >
      <label htmlFor={id}>Invite someone</label>
      <div>
        <input
          id={id}
          type="email"
          placeholder="name@example.com"
          autoComplete="off"
          aria-invalid={problem !== null}
          value={email}
          onChange={(event) => type(event.target.value)}
        />
        <button type="submit">Send invite</button>
      </div>
      {problem !== null && (
        <p role="alert" className={styles["problem"]}>
          {problem}
        </p>
      )}
      {sentTo !== null && (
        <p role="status">
          Invite sent to {sentTo}. It works once, within 24 hours. <CopyLink to={sentTo} />
        </p>
      )}
      {isClosed && problem === null && sentTo === null && (
        <p>Invites won&apos;t work until {world.isSignInOn ? "new accounts are open again" : "sign-in is back on"}.</p>
      )}
    </form>
  );
}
