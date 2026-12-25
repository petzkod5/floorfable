import type { AuthContext } from "better-auth";
import { z } from "zod";

import type { Answer, JoinRefusal } from "../lib/access-rules.ts";
import { MAX_PASSWORD, MIN_PASSWORD } from "../lib/auth-messages.ts";
import { hasText } from "../lib/has-text.ts";
import { authRefusal } from "./auth-refusal.ts";
import { answerStranger, confirmAccount, openForSuperAdmin } from "./joining.ts";

type Reset = { body: unknown; query: unknown; context: Pick<AuthContext, "internalAdapter"> };

const emailSchema = z.object({ email: z.string() });
const passwordSchema = z.object({ newPassword: z.string().min(MIN_PASSWORD).max(MAX_PASSWORD) });
const tokenSchema = z.object({ token: z.string() });

export async function refuseStrangers(): Promise<void> {
  refuseUnless(await answerStranger());
}

export async function letSuperAdminJoin(body: unknown): Promise<void> {
  const asked = emailSchema.safeParse(body).data;
  if (asked) {
    await openForSuperAdmin(asked.email);
  }
}

export async function confirmThroughPassword({ body, query, context }: Reset): Promise<void> {
  const token = [body, query].map((part) => tokenSchema.safeParse(part).data?.token).find((part) => hasText(part));
  if (token === undefined || !passwordSchema.safeParse(body).success) {
    return;
  }
  const { internalAdapter } = context;
  const link = await internalAdapter.findVerificationValue(`reset-password:${token}`);
  if (link && link.expiresAt > new Date()) {
    refuseUnless(await confirmAccount(link.value, "nothing"));
  }
}

function refuseUnless(answer: Answer<JoinRefusal>): void {
  if (answer !== "yes") {
    throw authRefusal("FORBIDDEN", answer);
  }
}
