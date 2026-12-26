import type { BetterAuthOptions } from "better-auth";
import { z } from "zod";

import { BLOCKED, PAUSED } from "../lib/auth-messages.ts";
import { authRefusal, backToSignIn } from "./auth-refusal.ts";
import { letIn } from "./people.ts";

type SessionHooks = NonNullable<NonNullable<BetterAuthOptions["databaseHooks"]>["session"]>;
type BeforeCreatingSession = NonNullable<NonNullable<SessionHooks["create"]>["before"]>;

const MAX_BROWSER_NAME = 300;
const CONFIRM_EMAIL = "/verify-email";
const sessionSchema = z.object({ user: z.object({ id: z.string() }) });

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
  const isOver = session !== undefined && typeof (await letIn(session.user.id)) === "string";
  return isOver ? null : answer;
}
