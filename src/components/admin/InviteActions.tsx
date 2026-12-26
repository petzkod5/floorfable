import { useRef, useState } from "react";
import type { ReactNode } from "react";

import { answerCancel, answerSendAgain, hasLinkToCopy } from "../../lib/access-rules.ts";
import type { Invite, SentInviteReply } from "../../lib/invites.ts";
import { cancelInvite, sendInviteAgain } from "./admin-api.ts";
import { CopyLink } from "./CopyLink.tsx";
import { isDoubleClick, noteButtonsChanged } from "./double-click.ts";
import { explainProblem } from "./explain-problem.ts";

export type InviteEvents = {
  onProblem: (problem: string | null) => void;
  onSentAgain: (sent: SentInviteReply) => void;
  onCancelled: (email: string) => void;
  onRefused: (problem: string) => void;
};

type InviteActionsProps = { invite: Invite; events: InviteEvents };

export function InviteActions({ invite, events }: InviteActionsProps): ReactNode {
  const { onProblem, onSentAgain, onCancelled, onRefused } = events;
  const again = useRef<HTMLButtonElement>(null);
  const [working, setWorking] = useState<"again" | "cancel" | null>(null);

  async function run(kind: "again" | "cancel", work: () => Promise<void>): Promise<void> {
    if (working !== null || isDoubleClick()) {
      return;
    }
    setWorking(kind);
    try {
      await work();
    } catch (error) {
      onRefused(explainProblem(error));
    }
    noteButtonsChanged();
    setWorking(null);
  }

  async function sendAgain(): Promise<void> {
    onSentAgain(await sendInviteAgain(invite.id));
  }

  async function cancel(): Promise<void> {
    await cancelInvite(invite.id);
    again.current?.focus();
    onCancelled(invite.email);
  }

  return (
    <div className="desk-invite-actions">
      {hasLinkToCopy(invite.state) && <CopyLink invite={invite} onProblem={onProblem} />}
      {answerSendAgain(invite) === "yes" && (
        <button
          ref={again}
          type="button"
          className="desk-action"
          aria-disabled={working !== null}
          onClick={() => {
            void run("again", sendAgain);
          }}
        >
          {working === "again" ? "Sending…" : "Send again"}
          <span className="sr-only"> to {invite.email}</span>
        </button>
      )}
      {answerCancel(invite) === "yes" && (
        <button
          type="button"
          className="desk-action"
          aria-disabled={working !== null}
          onClick={() => {
            void run("cancel", cancel);
          }}
        >
          Cancel<span className="sr-only"> the invite to {invite.email}</span>
        </button>
      )}
    </div>
  );
}
