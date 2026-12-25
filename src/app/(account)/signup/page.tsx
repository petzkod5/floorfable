import type { Metadata } from "next";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import type { ReactNode } from "react";

import { AuthForm } from "../../../components/account/AuthForm.tsx";
import { JoinRefused } from "../../../components/account/JoinRefused.tsx";
import { explainErrorCode } from "../../../lib/auth-messages.ts";
import { firstValue, safeNext } from "../../../lib/redirect.ts";
import type { SearchParam } from "../../../lib/redirect.ts";
import { answerVisitor } from "../../../server/joining.ts";
import { signInButtons } from "../../../server/providers.ts";
import { signedInUser } from "../../../server/signed-in-user.ts";

type PageProps = { searchParams: Promise<Record<string, SearchParam>> };

export const metadata: Metadata = { title: "Create an account · Floorfable" };

export default async function SignupPage({ searchParams }: PageProps): Promise<ReactNode> {
  const { next: wantedPage, error } = await searchParams;
  const next = safeNext(wantedPage);
  if (await signedInUser()) {
    redirect(next);
  }
  const { answer, isInvited } = await answerVisitor(await headers());
  if (answer !== "yes") {
    return <JoinRefused refusal={answer} next={next} />;
  }
  return (
    <AuthForm
      isCreating
      next={next}
      isInvited={isInvited}
      newcomers={answer}
      buttons={signInButtons()}
      testAccount={null}
      problem={explainErrorCode(firstValue(error))}
    />
  );
}
