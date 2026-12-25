import type { ReactNode } from "react";

import type { SignInButton } from "../../lib/sign-in-button.ts";

type WelcomeProps = { isInvited: boolean; buttons: SignInButton[] };

const oneOf = new Intl.ListFormat("en-GB", { type: "disjunction" });

export function Welcome({ isInvited, buttons }: WelcomeProps): ReactNode {
  if (!isInvited) {
    return <p>Create an account to walk through your own floor plans.</p>;
  }
  const ways = oneOf.format(["any email address", ...buttons.map(({ label }) => label)]);
  return (
    <>
      <h2>You&apos;re invited</h2>
      <p>Create an account to join the Floorfable Alpha. You can use {ways}.</p>
    </>
  );
}
