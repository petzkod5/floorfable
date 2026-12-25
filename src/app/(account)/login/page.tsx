import type { Metadata } from "next";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import type { ReactNode } from "react";

import { AuthForm } from "../../../components/account/AuthForm.tsx";
import { JoinRefused } from "../../../components/account/JoinRefused.tsx";
import { joinRefusalSchema } from "../../../lib/access-rules.ts";
import { explainErrorCode } from "../../../lib/auth-messages.ts";
import { firstValue, safeNext } from "../../../lib/redirect.ts";
import type { SearchParam } from "../../../lib/redirect.ts";
import { answerStranger, answerVisitor } from "../../../server/joining.ts";
import { signInButtons } from "../../../server/providers.ts";
import { signedInUser } from "../../../server/signed-in-user.ts";
import { findTestAccount } from "../../../server/test-account.ts";

type PageProps = { searchParams: Promise<Record<string, SearchParam>> };

export const metadata: Metadata = { title: "Sign in · Floorfable" };

export default async function LoginPage({ searchParams }: PageProps): Promise<ReactNode> {
  const { next: wantedPage, error } = await searchParams;
  const next = safeNext(wantedPage);
  if (await signedInUser()) {
    redirect(next);
  }
  const refusal = joinRefusalSchema.safeParse(firstValue(error)).data;
  if (refusal) {
    return <JoinRefused refusal={refusal} next={next} />;
  }
  const { answer, isInvited } = await answerVisitor(await headers());
  return (
    <AuthForm
      isCreating={false}
      isInvited={isInvited}
      next={next}
      newcomers={answer === "yes" ? answer : await answerStranger()}
      buttons={signInButtons()}
      testAccount={findTestAccount()}
      problem={explainErrorCode(firstValue(error))}
    />
  );
}
