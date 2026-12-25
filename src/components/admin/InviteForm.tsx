import { useId, useState } from "react";
import type { ReactNode } from "react";

import type { SentInviteReply } from "../../lib/invites.ts";
import { sendInvite } from "./admin-api.ts";
import { explainProblem } from "./explain-problem.ts";

type InviteFormProps = {
  doInvitesWork: boolean;
  onStart: () => void;
  onSent: (sent: SentInviteReply) => void;
};

export function InviteForm({ doInvitesWork, onStart, onSent }: InviteFormProps): ReactNode {
  const id = useId();
  const [email, setEmail] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  async function send(): Promise<void> {
    if (isSending) {
      return;
    }
    setIsSending(true);
    setProblem(null);
    onStart();
    try {
      onSent(await sendInvite(email));
      setEmail("");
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
    </form>
  );
}
