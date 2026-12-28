import type { ConnectedAppsReply } from "../../../lib/connected-apps.ts";
import { mcpAddress } from "../../../server/apps/app-address.ts";
import { listConnectedApps } from "../../../server/apps/connections.ts";
import { userRoute } from "../../../server/requests.ts";

export const runtime = "nodejs";

export const GET = userRoute(async (user, request) => {
  const reply: ConnectedAppsReply = { apps: await listConnectedApps(user.id), address: mcpAddress(request.headers) };
  return Response.json(reply, { headers: { "cache-control": "private, no-store" } });
});
