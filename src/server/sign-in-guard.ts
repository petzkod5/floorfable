import { AsyncLocalStorage } from "node:async_hooks";

import type { BetterAuthOptions } from "better-auth";
import { z } from "zod";

import { BLOCKED, PAUSED } from "../lib/auth-messages.ts";
import type { User } from "../lib/user.ts";
import { authRefusal, backToSignIn } from "./auth-refusal.ts";
import { letIn } from "./people.ts";

type SessionHooks = NonNullable<NonNullable<BetterAuthOptions["databaseHooks"]>["session"]>;
type BeforeCreatingSession = NonNullable<NonNullable<SessionHooks["create"]>["before"]>;

const MAX_BROWSER_NAME = 300;
const CONFIRM_EMAIL = "/verify-email";
const sessionSchema = z.object({ user: z.object({ id: z.string() }) });

const lookups = new AsyncLocalStorage<{ user: User | null }>();

export const admitToSignIn: BeforeCreatingSession = async ({ userId, userAgent }, call) => {
  const user = await letIn(userId);
  if (typeof user !== "string") {
    return { data: { userAgent: userAgent?.slice(0, MAX_BROWSER_NAME) } };
  }
  const code = user === BLOCKED || user === PAUSED ? user : "INVALID_EMAIL_OR_PASSWORD";
  throw call?.path === CONFIRM_EMAIL ? backToSignIn(code) : authRefusal("FORBIDDEN", code);
};

export async function sessionWhileLetIn(answer: unknown): Promise<unknown> {
  const session = sessionSchema.safeParse(answer).data;
  if (!session) {
    return answer;
  }
  const user = await letIn(session.user.id);
  if (typeof user === "string") {
    return null;
  }
  const lookup = lookups.getStore();
  if (lookup) {
    lookup.user = user;
  }
  return answer;
}

export async function findUserLetIn<Session extends { user: { id: string } }>(
  findSession: () => Promise<Session | null>,
): Promise<{ session: Session; user: User } | null> {
  const lookup: { user: User | null } = { user: null };
  const session = await lookups.run(lookup, findSession);
  const { user } = lookup;
  return session && user?.id === session.user.id ? { session, user } : null;
}
