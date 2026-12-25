import { useId, useState } from "react";
import type { ReactNode } from "react";

import type { SentInviteReply } from "../../lib/invites.ts";
import { sendInvite } from "./admin-api.ts";
import { CopyLink } from "./CopyLink.tsx";
import { explainProblem } from "./explain-problem.ts";

type InviteFormProps = { doInvitesWork: boolean; onSent: () => void };

export function InviteForm({ doInvitesWork, onSent }: InviteFormProps): ReactNode {
  const id = useId();
  const [email, setEmail] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const [sent, setSent] = useState<SentInviteReply | null>(null);

  async function send(): Promise<void> {
    if (isSending) {
      return;
    }
    setIsSending(true);
    setProblem(null);
    setSent(null);
    try {
      setSent(await sendInvite(email));
      setEmail("");
      onSent();
    } catch (error) {
      setProblem(explainProblem(error));
    }
    setIsSending(false);
  }

  return (
    <form
      noValidate
      className="desk-invite"
      onSubmit={(event) => {
        event.preventDefault();
        void send();
      }}
    >
      <label htmlFor={`${id}-email`}>Invite someone</label>
      <div>
        <input
          id={`${id}-email`}
          type="email"
          placeholder="name@example.com"
          autoComplete="off"
          aria-invalid={problem !== null}
          aria-describedby={`${id}-problem`}
          value={email}
          onChange={(event) => setEmail(event.target.value)}
        />
        <button type="submit" className="primary" aria-disabled={isSending}>
          {isSending ? "Sending…" : "Send invite"}
        </button>
      </div>
      {!doInvitesWork && <p>Invites don&apos;t work while new accounts are closed.</p>}
      {problem !== null && (
        <p id={`${id}-problem`} className="desk-problem" role="alert">
          {problem}
        </p>
      )}
      {sent && <SentNote sent={sent} onProblem={setProblem} />}
    </form>
  );
}

type SentNoteProps = { sent: SentInviteReply; onProblem: (problem: string | null) => void };

function SentNote({ sent: { invite, wasEmailed }, onProblem }: SentNoteProps): ReactNode {
  return (
    <div className={wasEmailed ? undefined : "desk-problem"} role={wasEmailed ? "status" : "alert"}>
      <p>
        {wasEmailed
          ? `Invite sent to ${invite.email}. It works once, within 24 hours.`
          : `The email to ${invite.email} couldn't be sent. The invite works, so copy the link and send it yourself.`}
      </p>
      <CopyLink invite={invite} onProblem={onProblem} />
    </div>
  );
}
