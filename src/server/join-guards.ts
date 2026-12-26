import { generateId } from "better-auth";
import type { AuthContext, BetterAuthOptions } from "better-auth";
import { APIError } from "better-auth/api";
import { z } from "zod";

import { BUSY } from "../lib/auth-messages.ts";
import { MAX_NAME, MAX_PICTURE_ADDRESS } from "./auth-bodies.ts";
import { authRefusal, refuseBusy } from "./auth-refusal.ts";
import { beginResetWith, beginSignUpWith } from "./auth-transactions.ts";
import { findOpenedInvite } from "./invite-link.ts";
import { saveInvite } from "./invites.ts";
import { admit, answerVisitor, confirmAccount, lineForLinksOf, prepareForPassword } from "./joining.ts";
import type { Confirmation } from "./joining.ts";
import { holdJoining } from "./locks.ts";
import { startReset } from "./replaced-passwords.ts";

type UserHooks = NonNullable<NonNullable<BetterAuthOptions["databaseHooks"]>["user"]>;
type BeforeCreatingUser = NonNullable<NonNullable<UserHooks["create"]>["before"]>;
type NewUser = Parameters<BeforeCreatingUser>[0];
type Reset = { body: unknown; context: Pick<AuthContext, "internalAdapter">; request?: Request | undefined };

const emailSchema = z.object({ email: z.string() });
const tokenSchema = z.object({ token: z.string() });
const requestsToJoin = new WeakSet<Request>();

export async function admitToSignUp(body: unknown, headers: Headers | undefined): Promise<void> {
  const { email } = emailSchema.parse(body);
  await refuseStrangers(headers);
  beginSignUpWith(async () => {
    await holdArrival(email, headers);
    await refuseStrangers(headers);
  });
}

export const admitNewUser: BeforeCreatingUser = async (user, call) => {
  const { email, emailVerified: isConfirmed } = user;
  const id = generateId();
  if (isConfirmed) {
    await holdArrival(email, call?.headers);
  }
  const invite = await findOpenedInvite(new Headers(call?.headers));
  if (isConfirmed) {
    const answer = await admit({ id, email, invite });
    if (answer !== "yes") {
      throw new APIError("FORBIDDEN", { code: answer });
    }
  } else if (invite) {
    await saveInvite(invite.id, { id, isNew: true });
  }
  return { data: { id, ...shortProfile(user) } };
};

export async function prepareToChoosePassword(body: unknown, headers: Headers | undefined): Promise<void> {
  const asked = emailSchema.safeParse(body).data;
  if (!asked) {
    return;
  }
  const invite = await findOpenedInvite(new Headers(headers));
  await prepareForPassword(asked.email, invite?.state === "waiting" ? invite : null);
}

export async function confirmThroughPassword({ body, context: { internalAdapter }, request }: Reset): Promise<void> {
  const { token } = tokenSchema.parse(body);
  const link = await internalAdapter.findVerificationValue(`reset-password:${token}`);
  if (!link || link.expiresAt <= new Date()) {
    return;
  }
  const user = await internalAdapter.findUserById(link.value);
  refuseUnless(user ? await confirmAccount(user, null) : "INVALID_TOKEN");
  if (request && user?.emailVerified === false) {
    requestsToJoin.add(request);
  }
  beginResetWith(async () => startReset(link), lineForLinksOf(link.value));
}

export function hasJustJoined(request: Request | undefined): boolean {
  return request !== undefined && requestsToJoin.has(request);
}

async function holdArrival(email: string, headers: Headers | undefined): Promise<void> {
  const invite = await findOpenedInvite(new Headers(headers));
  await holdJoining({ email, inviteId: invite?.id ?? null });
}

async function refuseStrangers(headers: Headers | undefined): Promise<void> {
  const { answer } = await answerVisitor(new Headers(headers));
  refuseUnless(answer);
}

function shortProfile({ name, image }: NewUser): Pick<NewUser, "name" | "image"> {
  const hasShortPicture = (image ?? "").length <= MAX_PICTURE_ADDRESS;
  return { name: name.replaceAll("\0", "").slice(0, MAX_NAME), image: hasShortPicture ? image : null };
}

function refuseUnless(answer: Confirmation): void {
  if (answer === BUSY) {
    throw refuseBusy();
  }
  if (answer !== "yes") {
    throw authRefusal("FORBIDDEN", answer);
  }
}
