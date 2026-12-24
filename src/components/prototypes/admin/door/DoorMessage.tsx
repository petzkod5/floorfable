import type { ReactNode } from "react";

import type { Answer } from "../rules.ts";

type Refusal = Exclude<Answer, "in">;

const MESSAGES: Record<Refusal, { title: string; text: string }> = {
  "invite-only": {
    title: "Floorfable is in Alpha and is invite-only",
    text: "If someone invited you, open the link in their email.",
  },
  "invite-expired": {
    title: "This invite has expired",
    text: "Invites work for 24 hours. Ask the person who invited you for a new one.",
  },
  "invite-used": {
    title: "This invite was already used",
    text: "Each invite makes one account. If it was yours, sign in.",
  },
  "invite-cancelled": {
    title: "This invite doesn't work any more",
    text: "Ask the person who invited you for a new one.",
  },
  closed: {
    title: "Floorfable isn't taking new accounts right now",
    text: "If you already have an account, you can still sign in.",
  },
  paused: {
    title: "Floorfable is paused",
    text: "Most people can't sign in for the moment. Your Fables are safe.",
  },
  blocked: { title: "This account is blocked", text: "You can't sign in with it." },
};

export function DoorMessage({ answer, onSignIn }: { answer: Answer; onSignIn: () => void }): ReactNode {
  if (answer === "in") {
    return null;
  }
  const { title, text } = MESSAGES[answer];
  return (
    <div className="account-message" role="status">
      <h2>{title}</h2>
      <p>{text}</p>
      <p className="account-links">
        <button type="button" className="link" onClick={onSignIn}>
          Sign in
        </button>
      </p>
    </div>
  );
}
