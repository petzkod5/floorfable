import type { BetterAuthOptions } from "better-auth";
import { z } from "zod";

import { BLOCKED, PAUSED } from "../lib/auth-messages.ts";
import { authRefusal, backToSignIn } from "./auth-refusal.ts";
import { db } from "./db.ts";
import { letIn } from "./people.ts";

type SessionHooks = NonNullable<NonNullable<BetterAuthOptions["databaseHooks"]>["session"]>;
type BeforeCreatingSession = NonNullable<NonNullable<SessionHooks["create"]>["before"]>;

const CONFIRM_EMAIL = "/verify-email";
const sessionSchema = z.object({ user: z.object({ id: z.string() }) });

export const admitToSignIn: BeforeCreatingSession = async ({ userId }, call) => {
  const user = letIn(await db(), userId);
  if (typeof user !== "string") {
    return;
  }
  const code = user === BLOCKED || user === PAUSED ? user : "INVALID_EMAIL_OR_PASSWORD";
  throw call?.path === CONFIRM_EMAIL ? backToSignIn(code) : authRefusal("FORBIDDEN", code);
};

export async function sessionWhileLetIn(answer: unknown): Promise<unknown> {
  const session = sessionSchema.safeParse(answer).data;
  const isOver = session !== undefined && typeof letIn(await db(), session.user.id) === "string";
  return isOver ? null : answer;
}
