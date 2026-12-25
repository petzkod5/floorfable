import type { ReactNode } from "react";

import type { SentInviteReply } from "../../lib/invites.ts";
import { CopyLink } from "./CopyLink.tsx";

type SentNoteProps = { sent: SentInviteReply; onProblem: (problem: string | null) => void };

export function SentNote({ sent: { invite, wasEmailed }, onProblem }: SentNoteProps): ReactNode {
  return (
    <div className={wasEmailed ? "desk-sent" : "desk-sent desk-problem"} role={wasEmailed ? "status" : "alert"}>
      <p>
        {wasEmailed
          ? `Invite sent to ${invite.email}. It works once, within 24 hours.`
          : `The email to ${invite.email} couldn't be sent. The invite works, so copy the link and send it yourself.`}
      </p>
      <CopyLink key={invite.id} invite={invite} onProblem={onProblem} />
    </div>
  );
}
