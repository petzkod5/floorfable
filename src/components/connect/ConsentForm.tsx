"use client";

import { useState } from "react";
import type { ReactNode, SubmitEvent } from "react";

import { consentReplySchema, scopesFor } from "../../lib/connected-apps.ts";
import { AuthProblem } from "../account/AuthProblem.tsx";
import { SubmitButton } from "../account/SubmitButton.tsx";
import { ChoiceOfAccess } from "./ChoiceOfAccess.tsx";

type ConsentFormProps = {
  app: { name: string; returnsTo: string; scopes: string[]; asksToChange: boolean };
  query: string;
  email: string;
};

const FAILED = "That didn't work. Go back to the app and connect it again from there.";

export function ConsentForm({ app, query, email }: ConsentFormProps): ReactNode {
  const [mayChange, setMayChange] = useState(app.asksToChange);
  const [isWorking, setIsWorking] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  async function answer(accept: boolean): Promise<void> {
    setIsWorking(true);
    setProblem(null);
    const scope = scopesFor(app.scopes, mayChange).join(" ");
    const url = await sendAnswer({ accept, ...(accept && { scope }), oauth_query: query });
    if (url === null) {
      setProblem(FAILED);
      setIsWorking(false);
      return;
    }
    globalThis.location.assign(url);
  }

  function refuse(): void {
    void answer(false);
  }

  function allow(event: SubmitEvent<HTMLFormElement>): void {
    event.preventDefault();
    void answer(true);
  }

  return (
    <form className="account-form connect-form" onSubmit={allow}>
      <h2>Connect {app.name} to your Fables?</h2>
      <p>
        The app gave itself that name. It gets the answer at <strong>{app.returnsTo}</strong>. Only go on if you just
        started this there yourself.
      </p>
      <ChoiceOfAccess asksToChange={app.asksToChange} mayChange={mayChange} onChoose={setMayChange} />
      <p>
        You&apos;re signed in as <strong>{email}</strong>. You can disconnect the app in the settings at any time.
      </p>
      <AuthProblem problem={problem} />
      <SubmitButton label="Allow" working={isWorking} />
      <button type="button" className="link" disabled={isWorking} onClick={refuse}>
        Don&apos;t allow
      </button>
    </form>
  );
}

async function sendAnswer(body: object): Promise<string | null> {
  try {
    const response = await fetch("/api/auth/oauth2/consent", {
      method: "POST",
      headers: { "content-type": "application/json", accept: "application/json" },
      body: JSON.stringify(body),
    });
    return consentReplySchema.safeParse(await response.json()).data?.url ?? null;
  } catch (error) {
    console.error(error);
    return null;
  }
}
