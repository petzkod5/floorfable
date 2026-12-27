import { requireSetting } from "../../src/server/env.ts";
import { ask } from "./ask.ts";
import type { Visitor } from "./ask.ts";
import { signIn } from "./sign-in.ts";

export async function becomeFirstAdmin(): Promise<Visitor> {
  const visitor = await signIn(requireSetting("ADMIN_EMAILS"), "10.0.0.1");
  await ask("/api/admin/settings", { headers: visitor });
  return visitor;
}
