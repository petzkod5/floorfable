import type { Metadata } from "next";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import type { ReactNode } from "react";

import { AuthForm } from "../../../components/account/AuthForm.tsx";
import { JoinRefused } from "../../../components/account/JoinRefused.tsx";
import { OneMoreStep } from "../../../components/account/OneMoreStep.tsx";
import { joinRefusalSchema } from "../../../lib/access-rules.ts";
import type { Answer, JoinRefusal } from "../../../lib/access-rules.ts";
import { explainErrorCode, PASSWORD_NEEDED, PAUSED } from "../../../lib/auth-messages.ts";
import { firstValue, safeNext } from "../../../lib/redirect.ts";
import type { SearchParam } from "../../../lib/redirect.ts";
import { answerStranger, answerVisitor } from "../../../server/joining.ts";
import { signInButtons } from "../../../server/providers.ts";
import { signedInUser } from "../../../server/signed-in-user.ts";
import { findTestAccount } from "../../../server/test-account.ts";

type PageProps = { searchParams: Promise<Record<string, SearchParam>> };

export const metadata: Metadata = { title: "Sign in · Floorfable" };

export default async function LoginPage({ searchParams }: PageProps): Promise<ReactNode> {
  const { next: wantedPage, error: errors, form } = await searchParams;
  const next = safeNext(wantedPage);
  if (await signedInUser()) {
    redirect(next);
  }
  const error = firstValue(errors);
  const strangers = await answerStranger();
  const refusal = findRefusal(strangers, error, firstValue(form) !== null);
  if (refusal) {
    return <JoinRefused refusal={refusal} next={next} />;
  }
  if (error === PASSWORD_NEEDED) {
    return <OneMoreStep next={next} />;
  }
  const { answer, isInvited } = await answerVisitor(await headers());
  return (
    <AuthForm
      isCreating={false}
      isInvited={isInvited}
      next={next}
      newcomers={answer === "yes" ? answer : strangers}
      buttons={signInButtons()}
      testAccount={findTestAccount()}
      problem={error === PAUSED ? null : explainErrorCode(error)}
    />
  );
}

function findRefusal(strangers: Answer<JoinRefusal>, error: string | null, wantsForm: boolean): JoinRefusal | null {
  const refusal = joinRefusalSchema.safeParse(error).data ?? null;
  if (strangers !== PAUSED) {
    return refusal === PAUSED ? null : refusal;
  }
  return wantsForm || (error !== null && refusal === null) ? null : PAUSED;
}
