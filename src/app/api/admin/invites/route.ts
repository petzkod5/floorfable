import { z } from "zod";

import type { InvitesReply } from "../../../../lib/invites.ts";
import type { Admin } from "../../../../server/admin-change.ts";
import { adminRoute } from "../../../../server/admin.ts";
import { db } from "../../../../server/db.ts";
import { answerSent, changeInviteAsAdmin, inviteTo } from "../../../../server/invite-changes.ts";
import { listInvites } from "../../../../server/invites.ts";
import { readJson } from "../../../../server/requests.ts";

export const runtime = "nodejs";

const MAX_LENGTH = 500;
const wantedSchema = z.object({
  email: z.string().trim().toLowerCase().pipe(z.email("Enter a valid email address.")),
});

async function list(): Promise<Response> {
  const invites = listInvites(await db());
  return Response.json({ invites } satisfies InvitesReply, { headers: { "cache-control": "private, no-store" } });
}

async function send(request: Request, admin: Admin): Promise<Response> {
  const wanted = await readJson(request, wantedSchema, MAX_LENGTH);
  if (wanted instanceof Response) {
    return wanted;
  }
  const invite = await changeInviteAsAdmin(admin, inviteTo(wanted.email));
  return invite instanceof Response ? invite : answerSent(invite, request.headers);
}

export const { GET, HEAD, POST, PUT, PATCH, DELETE, OPTIONS } = adminRoute({ GET: list, POST: send });
