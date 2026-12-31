import { APP_SCOPES } from "../../../../../lib/connected-apps.ts";
import { issuerFor } from "../../../../../server/apps/app-address.ts";
import { GRANTS, SECRET_KINDS } from "../../../../../server/apps/app-sign-in.ts";

export const runtime = "nodejs";

export function GET({ headers }: Request): Response {
  const issuer = issuerFor(headers);
  return Response.json({
    issuer,
    authorization_endpoint: `${issuer}/oauth2/authorize`,
    token_endpoint: `${issuer}/oauth2/token`,
    registration_endpoint: `${issuer}/oauth2/register`,
    revocation_endpoint: `${issuer}/oauth2/revoke`,
    scopes_supported: APP_SCOPES,
    response_types_supported: ["code"],
    response_modes_supported: ["query"],
    grant_types_supported: GRANTS,
    token_endpoint_auth_methods_supported: SECRET_KINDS,
    revocation_endpoint_auth_methods_supported: SECRET_KINDS,
    code_challenge_methods_supported: ["S256"],
    authorization_response_iss_parameter_supported: true,
  });
}
