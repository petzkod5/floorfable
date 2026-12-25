import { headers } from "next/headers";
import { redirect } from "next/navigation";

import { withNext } from "../lib/redirect.ts";
import type { User } from "../lib/user.ts";
import { currentUser } from "./auth.ts";

export async function signedInUser(): Promise<User | null> {
  return findUser(await headers());
}

export async function findUser(requestHeaders: Headers): Promise<User | null> {
  try {
    return await currentUser(requestHeaders);
  } catch (error) {
    console.error("Couldn't look up who is signed in:", error);
    return null;
  }
}

export async function requireSignedIn(here: string): Promise<User> {
  return (await signedInUser()) ?? redirect(withNext("/login", here));
}
