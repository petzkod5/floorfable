import { generateId } from "better-auth";
import type { AuthContext, BetterAuthOptions } from "better-auth";
import { APIError } from "better-auth/api";
import { z } from "zod";

import { MAX_PASSWORD, MIN_PASSWORD } from "../lib/auth-messages.ts";
import { hasText } from "../lib/has-text.ts";
import { authRefusal } from "./auth-refusal.ts";
import { db } from "./db.ts";
import { findOpenedInvite } from "./invite-link.ts";
import { saveInvite } from "./invites.ts";
import { admit, answerVisitor, confirmAccount, offerToUnconfirmed, openForSuperAdmin } from "./joining.ts";
import type { Confirmation } from "./joining.ts";

type UserHooks = NonNullable<NonNullable<BetterAuthOptions["databaseHooks"]>["user"]>;
type BeforeCreatingUser = NonNullable<NonNullable<UserHooks["create"]>["before"]>;
type Reset = { body: unknown; query: unknown; context: Pick<AuthContext, "internalAdapter"> };

const emailSchema = z.object({ email: z.string() });
const passwordSchema = z.object({ newPassword: z.string().min(MIN_PASSWORD).max(MAX_PASSWORD) });
const tokenSchema = z.object({ token: z.string() });

export async function refuseStrangers(headers: Headers | undefined): Promise<void> {
  const { answer } = await answerVisitor(new Headers(headers));
  refuseUnless(answer);
}

export const admitNewUser: BeforeCreatingUser = async ({ email, emailVerified: isConfirmed }, call) => {
  const id = generateId();
  const invite = await findOpenedInvite(new Headers(call?.headers));
  const database = await db();
  if (isConfirmed) {
    const answer = admit(database, { id, email, invite });
    if (answer !== "yes") {
      throw new APIError("FORBIDDEN", { code: answer });
    }
  } else if (invite) {
    saveInvite(database, invite.id, { id, isNew: true });
  }
  return { data: { id } };
};

export async function prepareToChoosePassword(body: unknown, headers: Headers | undefined): Promise<void> {
  const asked = emailSchema.safeParse(body).data;
  if (!asked) {
    return;
  }
  await openForSuperAdmin(asked.email);
  const invite = await findOpenedInvite(new Headers(headers));
  if (invite?.state === "waiting") {
    await offerToUnconfirmed(asked.email, invite);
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

function refuseUnless(answer: Confirmation): void {
  if (answer !== "yes") {
    throw authRefusal("FORBIDDEN", answer);
  }
}
