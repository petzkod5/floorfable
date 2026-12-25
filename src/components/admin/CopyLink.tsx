import { useState } from "react";
import type { ReactNode } from "react";

import type { Invite } from "../../lib/invites.ts";
import { copyInviteLink } from "./copy-invite-link.ts";
import { explainProblem } from "./explain-problem.ts";

type CopyLinkProps = { invite: Invite; onProblem: (problem: string | null) => void };

export function CopyLink({ invite, onProblem }: CopyLinkProps): ReactNode {
  const [isCopied, setIsCopied] = useState(false);

  async function copy(): Promise<void> {
    setIsCopied(false);
    onProblem(null);
    try {
      await copyInviteLink(invite.id);
      setIsCopied(true);
    } catch (error) {
      onProblem(explainProblem(error));
    }
  }

  return (
    <button
      type="button"
      className="desk-action"
      onClick={() => {
        void copy();
      }}
    >
      <span aria-live="polite">{isCopied ? "Copied" : "Copy link"}</span>
      <span className="sr-only"> for {invite.email}</span>
    </button>
  );
}
