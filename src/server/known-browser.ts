import { createHash, randomBytes } from "node:crypto";

import { z } from "zod";

import { findCookie } from "./cookies.ts";
import { wasCheckedAgainst } from "./password-turns.ts";
import { findUnconfirmedAccount } from "./people.ts";
import { findCredential } from "./replaced-passwords.ts";

type KnownBrowser = { name: string; value: string; options: CookieOptions };
type CookieOptions = { httpOnly: true; sameSite: "lax"; path: string; maxAge: number; secure: boolean };
type Tried = { email: string; password: string };

const NAME = "floorfable-knows-password";
const ONE_DAY = 24 * 60 * 60;
const signedUpSchema = z.object({ user: z.object({ id: z.string() }) });

export function knownBrowser(credentialId: string | null, address: string): KnownBrowser {
  return {
    name: NAME,
    value: proofOf(credentialId ?? randomBytes(32)),
    options: {
      httpOnly: true,
      sameSite: "lax",
      path: "/api/auth",
      maxAge: ONE_DAY,
      secure: address.startsWith("https://"),
    },
  };
}

export async function isKnownBrowser(userId: string, headers: Headers): Promise<boolean> {
  const credential = await findCredential(userId);
  return credential !== null && findCookie(headers, NAME) === proofOf(credential.id);
}

export async function credentialFromSignUp(answer: unknown): Promise<string | null> {
  const signedUp = signedUpSchema.safeParse(answer).data;
  const credential = signedUp ? await findCredential(signedUp.user.id) : null;
  return credential?.id ?? null;
}

export async function credentialFromSignIn({ email, password }: Tried): Promise<string | null> {
  const userId = await findUnconfirmedAccount(email);
  const credential = userId === null ? null : await findCredential(userId);
  return credential && wasCheckedAgainst(password, credential.password) ? credential.id : null;
}

function proofOf(credentialId: string | Buffer): string {
  return createHash("sha256").update(credentialId).digest("hex");
}
