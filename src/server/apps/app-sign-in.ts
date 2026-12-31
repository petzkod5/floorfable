import { oauthProvider } from "@better-auth/oauth-provider";

import { APP_SCOPES } from "../../lib/connected-apps.ts";
import { storedIdentifier } from "../stored-identifier.ts";
import { everyMcpAddress } from "./app-address.ts";

const ONE_HOUR = 60 * 60;
const ONE_DAY = 24 * ONE_HOUR;

export const SECRET_KINDS = ["none", "client_secret_basic", "client_secret_post"] as const;
export const GRANTS = ["authorization_code", "refresh_token"] as const;

export function appSignIn(): ReturnType<typeof oauthProvider> {
  return oauthProvider({
    loginPage: "/connect/sign-in",
    consentPage: "/connect",
    scopes: APP_SCOPES,
    grantTypes: [...GRANTS],
    resources: everyMcpAddress(),
    enforcePerClientResources: false,
    disableJwtPlugin: true,
    storeTokens: { hash: storedIdentifier },
    accessTokenExpiresIn: ONE_HOUR,
    refreshTokenExpiresIn: 30 * ONE_DAY,
    refreshTokenReuseInterval: 0,
    allowDynamicClientRegistration: true,
    allowUnauthenticatedClientRegistration: true,
    clientRegistrationDefaultApplicationType: "infer",
    rateLimit: {
      register: { window: ONE_HOUR, max: 20 },
      token: { window: 60, max: 60 },
    },
    schema: {
      oauthClient: { modelName: "oauth_clients" },
      oauthResource: { modelName: "oauth_resources" },
      oauthClientResource: { modelName: "oauth_client_resources" },
      oauthClientAssertion: { modelName: "oauth_client_assertions" },
      oauthRefreshToken: { modelName: "oauth_refresh_tokens" },
      oauthAccessToken: { modelName: "oauth_access_tokens" },
      oauthConsent: { modelName: "oauth_consents" },
    },
  });
}
