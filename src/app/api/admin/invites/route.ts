import { z } from "zod";

import { mayInvite } from "../../../../lib/access-rules.ts";
import type { Invite, InvitesReply, SentInviteReply } from "../../../../lib/invites.ts";
import { changeAsAdmin } from "../../../../server/admin-change.ts";
import type { Admin, AdminChange } from "../../../../server/admin-change.ts";
import { adminRoute } from "../../../../server/admin.ts";
import { db } from "../../../../server/db.ts";
import { emailInvite } from "../../../../server/invite-email.ts";
import { inviteLink } from "../../../../server/invite-link.ts";
import { addInvite, listInvites, replaceUnusedInvite } from "../../../../server/invites.ts";
import { hasConfirmedAccount } from "../../../../server/people.ts";
import { fail, readJson } from "../../../../server/requests.ts";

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
  const invite = await changeAsAdmin(admin, inviteTo(wanted.email));
  if (invite === "not-allowed") {
    return fail(403, "Only an admin can invite people.");
  }
  if (invite === "has-account") {
    return fail(409, `${wanted.email} already has an account.`);
  }
  const wasEmailed = await emailInvite(invite.email, await inviteLink(invite.id, request.headers));
  return Response.json({ invite, wasEmailed } satisfies SentInviteReply, { status: 201 });
}

function inviteTo(email: string): AdminChange<Invite | "has-account"> {
  return {
    isAllowed: ({ role }) => mayInvite(role),
    apply: (database, admin) => {
      if (hasConfirmedAccount(database, email)) {
        return { result: "has-account", entry: null };
      }
      const action = replaceUnusedInvite(database, email) ? "sent-invite-again" : "sent-invite";
      const result = addInvite(database, email, admin.email);
      return { result, entry: { action, about: email, before: null, after: null } };
    },
  };
}

export const { GET, HEAD, POST, PUT, PATCH, DELETE, OPTIONS } = adminRoute({ GET: list, POST: send });
