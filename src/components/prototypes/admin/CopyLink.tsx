import { useState } from "react";
import type { ReactNode } from "react";

import { inviteLink } from "./invite-email.ts";

export function CopyLink({ to }: { to: string }): ReactNode {
  const [copied, setCopied] = useState<string | null>(null);

  async function copy(): Promise<void> {
    await navigator.clipboard.writeText(inviteLink(to));
    setCopied(to);
  }

  return (
    <button
      type="button"
      className="link"
      onClick={() => {
        void copy();
      }}
    >
      {copied === to ? "Copied" : "Copy link"}
    </button>
  );
}
