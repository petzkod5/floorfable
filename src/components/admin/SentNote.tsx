import type { ReactNode } from "react";

import type { SentInviteReply } from "../../lib/invites.ts";
import { CopyLink } from "./CopyLink.tsx";

type SentNoteProps = { sent: SentInviteReply; canJoin: boolean; onProblem: (problem: string | null) => void };

export function SentNote({ sent: { invite, wasEmailed }, canJoin, onProblem }: SentNoteProps): ReactNode {
  const limits = canJoin ? "It works once, within 24 hours." : "It expires in 24 hours, even if it doesn't work yet.";
  return (
    <div className={wasEmailed ? "desk-sent" : "desk-sent desk-problem"} role={wasEmailed ? "status" : "alert"}>
      <p>
        {wasEmailed
          ? `Invite sent to ${invite.email}. ${limits}`
          : `The email to ${invite.email} couldn't be sent. Copy the link and send it yourself. ${limits}`}
      </p>
      <CopyLink key={invite.id} invite={invite} onProblem={onProblem} />
    </div>
  );
}
