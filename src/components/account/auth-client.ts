import { createAuthClient } from "better-auth/client";

import type { AuthFailure } from "../../lib/auth-messages.ts";

export const authClient = createAuthClient();

export type AuthCall = () => Promise<{ error: AuthFailure | null }>;

export async function failureOf(call: AuthCall): Promise<AuthFailure | null> {
  try {
    const { error } = await call();
    return error;
  } catch (error) {
    console.error(error);
    return { status: 0 };
  }
}
