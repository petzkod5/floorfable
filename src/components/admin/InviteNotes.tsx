import type { ReactNode, Ref } from "react";

import type { SentInviteReply } from "../../lib/invites.ts";
import { SentNote } from "./SentNote.tsx";

export type InviteNews = { sent: SentInviteReply } | { cancelled: string };

type InviteNotesProps = {
  ref: Ref<HTMLDivElement>;
  news: InviteNews | null;
  problem: string | null;
  canJoin: boolean;
  onProblem: (problem: string | null) => void;
};

export function InviteNotes({ ref, news, problem, canJoin, onProblem }: InviteNotesProps): ReactNode {
  return (
    <div ref={ref} tabIndex={-1} className="desk-invite-notes">
      {problem !== null && (
        <p className="desk-problem" role="alert">
          {problem}
        </p>
      )}
      {news && "sent" in news && <SentNote sent={news.sent} canJoin={canJoin} onProblem={onProblem} />}
      {news && "cancelled" in news && <p role="status">The invite to {news.cancelled} was cancelled.</p>}
    </div>
  );
}
