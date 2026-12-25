import { beforeAll, vi } from "vitest";

import { POST as sendAgain } from "../app/api/admin/invites/again/route.ts";
import { POST as cancel } from "../app/api/admin/invites/cancel/route.ts";
import { POST as send } from "../app/api/admin/invites/route.ts";
import { GET as open } from "../app/invite/[code]/route.ts";
import { cookieFrom, newUser } from "./accounts.ts";
import { linkInEmail } from "./mailbox.ts";

const ADMIN = "boss@example.com";
let adminCookie = "";

export function offerInvites(): void {
  beforeAll(async () => {
    vi.stubEnv("ADMIN_EMAILS", ADMIN);
    const { cookie } = await newUser(ADMIN);
    adminCookie = cookie;
  });
}

export async function sendInvite(email: string): Promise<Response> {
  return send(asAdmin({ email }));
}

export async function sendInviteAgain(id: string): Promise<Response> {
  return sendAgain(asAdmin({ id }));
}

export async function cancelInvite(id: string): Promise<Response> {
  return cancel(asAdmin({ id }));
}

export async function openInvite(link: string): Promise<string> {
  const code = new URL(link).pathname.replace("/invite/", "");
  return cookieFrom(await open(new Request(link), { params: Promise.resolve({ code }) }));
}

export async function invite(email: string): Promise<string> {
  await sendInvite(email);
  return openInvite(linkInEmail());
}

function asAdmin(wanted: object): Request {
  return new Request("http://localhost/api/admin/invites", {
    method: "POST",
    headers: { cookie: adminCookie, host: "localhost" },
    body: JSON.stringify(wanted),
  });
}
