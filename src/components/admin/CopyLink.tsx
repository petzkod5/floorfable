import type { ReactNode } from "react";

import type { Invite } from "../../lib/invites.ts";
import { explainProblem } from "../explain-problem.ts";
import { copyInviteLink } from "./copy-invite-link.ts";
import { useCopied } from "./use-copied.ts";

type CopyLinkProps = { invite: Invite; onProblem: (problem: string | null) => void };

export function CopyLink({ invite, onProblem }: CopyLinkProps): ReactNode {
  const { isCopied, noteCopied, forget } = useCopied();

  async function copy(): Promise<void> {
    forget();
    onProblem(null);
    try {
      await copyInviteLink(invite.id);
      noteCopied();
    } catch (error) {
      onProblem(explainProblem(error));
    }
  }

  return (
    <button
      type="button"
      className="quiet desk-action"
      onClick={() => {
        void copy();
      }}
    >
      <span aria-live="polite">{isCopied ? "Copied" : "Copy link"}</span>
      <span className="sr-only"> for {invite.email}</span>
    </button>
  );
}
