import { useState } from "react";

import { useAdmin } from "./AdminWorld.tsx";
import { sendInvite } from "./changes.ts";
import { refuseInvite } from "./rules.ts";

type InviteForm = {
  email: string;
  problem: string | null;
  sentTo: string | null;
  type: (email: string) => void;
  send: () => void;
};

export function useInviteForm(): InviteForm {
  const { world, apply } = useAdmin();
  const [email, setEmail] = useState("");
  const [problem, setProblem] = useState<string | null>(null);
  const [sentTo, setSentTo] = useState<string | null>(null);

  function type(typed: string): void {
    setEmail(typed);
    setProblem(null);
  }

  function send(): void {
    const address = email.trim().toLowerCase();
    const refusal = refuseInvite(world, address);
    setProblem(refusal);
    setSentTo(refusal === null ? address : null);
    if (refusal === null) {
      apply(sendInvite(address));
      setEmail("");
    }
  }

  return { email, problem, sentTo, type, send };
}
