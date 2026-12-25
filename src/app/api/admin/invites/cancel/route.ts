import type { Admin } from "../../../../../server/admin-change.ts";
import { adminRoute } from "../../../../../server/admin.ts";
import { cancelInvite, changeAskedInvite } from "../../../../../server/invite-changes.ts";

export const runtime = "nodejs";

async function cancel(request: Request, admin: Admin): Promise<Response> {
  const invite = await changeAskedInvite(request, admin, cancelInvite);
  return invite instanceof Response ? invite : new Response(null, { status: 204 });
}

export const { GET, HEAD, POST, PUT, PATCH, DELETE, OPTIONS } = adminRoute({ POST: cancel });
