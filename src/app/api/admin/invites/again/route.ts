import type { Admin } from "../../../../../server/admin-change.ts";
import { adminRoute } from "../../../../../server/admin.ts";
import { answerSent, changeAskedInvite, inviteAgain } from "../../../../../server/invite-changes.ts";

export const runtime = "nodejs";

async function sendAgain(request: Request, admin: Admin): Promise<Response> {
  const invite = await changeAskedInvite(request, admin, inviteAgain);
  return invite instanceof Response ? invite : answerSent(invite, request.headers);
}

export const { GET, HEAD, POST, PUT, PATCH, DELETE, OPTIONS } = adminRoute({ POST: sendAgain });
