import type { Migration } from "./migration.ts";

export const noUsableSecrets: Migration = {
  name: "no-usable-secrets",
  sql: `
    UPDATE verifications
      SET identifier = translate(encode(sha256(convert_to(identifier, 'UTF8')), 'base64'), '+/=', '-_');
    UPDATE accounts
      SET "accessToken" = NULL, "refreshToken" = NULL, "idToken" = NULL,
        "accessTokenExpiresAt" = NULL, "refreshTokenExpiresAt" = NULL;
    UPDATE sessions SET "userAgent" = left("userAgent", 300) WHERE length("userAgent") > 300;
  `,
};
