import { APP_SCOPES } from "../../../../../lib/connected-apps.ts";
import { issuerFor, mcpAddress } from "../../../../../server/apps/app-address.ts";

export const runtime = "nodejs";

export function GET({ headers }: Request): Response {
  return Response.json({
    resource: mcpAddress(headers),
    resource_name: "Floorfable",
    authorization_servers: [issuerFor(headers)],
    scopes_supported: APP_SCOPES,
    bearer_methods_supported: ["header"],
  });
}
