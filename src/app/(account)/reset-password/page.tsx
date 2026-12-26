import type { Metadata } from "next";
import type { ReactNode } from "react";

import { ResetPassword } from "../../../components/account/ResetPassword.tsx";
import { firstValue } from "../../../lib/redirect.ts";
import type { SearchParam } from "../../../lib/redirect.ts";
import { answerLinkHolder } from "../../../server/password-links.ts";

type PageProps = { searchParams: Promise<Record<string, SearchParam>> };

export const metadata: Metadata = { title: "Choose a password · Floorfable", referrer: "no-referrer" };

export default async function ResetPasswordPage({ searchParams }: PageProps): Promise<ReactNode> {
  const { token: tokens } = await searchParams;
  const token = firstValue(tokens);
  const answer = token === null ? null : await answerLinkHolder(token);
  return <ResetPassword link={token !== null && answer !== null ? { token, answer } : null} />;
}
