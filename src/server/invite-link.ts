import { createHmac, hkdf, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";

import type { Invite } from "../lib/invites.ts";
import { findAuthAddress } from "./auth-address.ts";
import { findCookie } from "./cookies.ts";
import { findInvite } from "./invites.ts";

const COOKIE = "floorfable-invite";
const COOKIE_SECONDS = 60 * 60;
const PURPOSE = "floorfable invite link";
const KEY_BYTES = 32;
const deriveKey = promisify(hkdf);

export async function inviteLink(id: string, headers: Headers): Promise<string> {
  const { baseURL } = await findAuthAddress();
  const address = typeof baseURL === "string" ? baseURL : `http://${headers.get("host") ?? "localhost:3000"}`;
  return new URL(`/invite/${await codeFor(id)}`, address).href;
}

export async function cookieForInvite(code: string): Promise<string> {
  const { baseURL } = await findAuthAddress();
  const isGenuine = (await readCode(code)) !== null;
  const secure = typeof baseURL === "string" && baseURL.startsWith("https://") ? "; Secure" : "";
  const kept = isGenuine ? `${code}; Max-Age=${COOKIE_SECONDS}` : "; Max-Age=0";
  return `${COOKIE}=${kept}; Path=/; HttpOnly; SameSite=Lax${secure}`;
}

export async function findOpenedInvite(headers: Headers): Promise<Invite | null> {
  const code = findCookie(headers, COOKIE);
  const id = code === null ? null : await readCode(code);
  return id === null ? null : findInvite(id);
}

export async function findUnusedInvite(headers: Headers): Promise<Invite | null> {
  const invite = await findOpenedInvite(headers);
  return invite?.state === "waiting" ? invite : null;
}

async function readCode(code: string): Promise<string | null> {
  const id = code.replace(/\..*$/su, "");
  const given = Buffer.from(code);
  const genuine = Buffer.from(await codeFor(id));
  return given.length === genuine.length && timingSafeEqual(given, genuine) ? id : null;
}

async function codeFor(id: string): Promise<string> {
  const { secret } = await findAuthAddress();
  const key = Buffer.from(await deriveKey("sha256", secret, "", PURPOSE, KEY_BYTES));
  return `${id}.${createHmac("sha256", key).update(id).digest("hex")}`;
}
