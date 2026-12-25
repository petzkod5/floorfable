import { z } from "zod";

import { hasLinkToCopy, mayInvite } from "../../../../../lib/access-rules.ts";
import type { Invite, InviteLinkReply } from "../../../../../lib/invites.ts";
import { changeAsAdmin } from "../../../../../server/admin-change.ts";
import type { Admin, AdminChange } from "../../../../../server/admin-change.ts";
import { adminRoute } from "../../../../../server/admin.ts";
import { inviteLink } from "../../../../../server/invite-link.ts";
import { findInvite } from "../../../../../server/invites.ts";
import { fail, readJson } from "../../../../../server/requests.ts";

export const runtime = "nodejs";

const MAX_LENGTH = 100;
const wantedSchema = z.object({ id: z.string() });

async function copy(request: Request, admin: Admin): Promise<Response> {
  const wanted = await readJson(request, wantedSchema, MAX_LENGTH);
  if (wanted instanceof Response) {
    return wanted;
  }
  const invite = await changeAsAdmin(admin, copyLinkOf(wanted.id));
  if (invite === "not-allowed") {
    return fail(403, "Only an admin can copy the link of an invite.");
  }
  if (invite === "has-ended") {
    return fail(409, "That invite doesn't work any more, so there's no link to copy.");
  }
  const link = await inviteLink(invite.id, request.headers);
  return Response.json({ link } satisfies InviteLinkReply, { headers: { "cache-control": "private, no-store" } });
}

function copyLinkOf(id: string): AdminChange<Invite | "has-ended"> {
  return {
    isAllowed: ({ role }) => mayInvite(role),
    apply: (database) => {
      const invite = findInvite(database, id);
      if (!invite || !hasLinkToCopy(invite.state)) {
        return { result: "has-ended", entry: null };
      }
      return {
        result: invite,
        entry: { action: "copied-invite-link", about: invite.email, before: null, after: null },
      };
    },
  };
}

export const { GET, HEAD, POST, PUT, PATCH, DELETE, OPTIONS } = adminRoute({ POST: copy });
