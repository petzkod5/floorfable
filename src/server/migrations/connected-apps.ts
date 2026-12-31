import type { Migration } from "./migration.ts";

export const connectedApps: Migration = {
  name: "connected-apps",
  sql: `
    CREATE TABLE oauth_clients (
      id text PRIMARY KEY,
      "clientId" text NOT NULL UNIQUE,
      "clientSecret" text,
      "clientDiscoveryId" text,
      disabled boolean DEFAULT false,
      "skipConsent" boolean,
      "enableEndSession" boolean,
      "subjectType" text,
      scopes text,
      "clientCredentialsScopes" text,
      "userId" text REFERENCES users(id) ON DELETE SET NULL,
      "createdAt" timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
      "updatedAt" timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
      name text,
      uri text,
      icon text,
      contacts text,
      tos text,
      policy text,
      "softwareId" text,
      "softwareVersion" text,
      "softwareStatement" text,
      "redirectUris" text NOT NULL,
      "postLogoutRedirectUris" text,
      "backchannelLogoutUri" text,
      "backchannelLogoutSessionRequired" boolean,
      "tokenEndpointAuthMethod" text,
      "applicationType" text,
      jwks text,
      "jwksUri" text,
      "grantTypes" text,
      "responseTypes" text,
      "requirePKCE" boolean,
      "dpopBoundAccessTokens" boolean DEFAULT false,
      "referenceId" text,
      metadata jsonb
    );
    CREATE INDEX oauth_clients_by_user ON oauth_clients("userId");
    CREATE INDEX oauth_clients_by_age ON oauth_clients("updatedAt");

    CREATE TABLE oauth_resources (
      id text PRIMARY KEY,
      identifier text NOT NULL UNIQUE,
      name text NOT NULL,
      "accessTokenTtl" integer,
      "refreshTokenTtl" integer,
      "signingAlgorithm" text,
      "signingKeyId" text,
      "allowedScopes" text,
      "customClaims" jsonb,
      "dpopBoundAccessTokensRequired" boolean DEFAULT false,
      disabled boolean DEFAULT false,
      "createdAt" timestamptz,
      "updatedAt" timestamptz,
      "policyVersion" integer DEFAULT 1,
      metadata jsonb
    );

    CREATE TABLE oauth_client_resources (
      id text PRIMARY KEY,
      "clientId" text NOT NULL REFERENCES oauth_clients("clientId") ON DELETE CASCADE,
      "resourceId" text NOT NULL REFERENCES oauth_resources(identifier) ON DELETE CASCADE,
      metadata jsonb,
      "createdAt" timestamptz,
      UNIQUE ("clientId", "resourceId")
    );
    CREATE INDEX oauth_client_resources_by_resource ON oauth_client_resources("resourceId");
    CREATE TABLE oauth_client_assertions (
      id text PRIMARY KEY,
      "expiresAt" timestamptz NOT NULL
    );

    CREATE TABLE oauth_consents (
      id text PRIMARY KEY,
      "clientId" text NOT NULL REFERENCES oauth_clients("clientId") ON DELETE CASCADE,
      "userId" text NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      "referenceId" text,
      resources text,
      "requestedUserInfoClaims" text,
      scopes text NOT NULL,
      "createdAt" timestamptz NOT NULL,
      "updatedAt" timestamptz NOT NULL,
      UNIQUE ("userId", "clientId")
    );
    CREATE INDEX oauth_consents_by_client ON oauth_consents("clientId");

    CREATE TABLE oauth_refresh_tokens (
      id text PRIMARY KEY,
      token text NOT NULL UNIQUE,
      "clientId" text NOT NULL REFERENCES oauth_clients("clientId") ON DELETE CASCADE,
      "sessionId" text REFERENCES sessions(id) ON DELETE SET NULL,
      "userId" text NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      "referenceId" text,
      "authorizationCodeId" text,
      resources text,
      "requestedUserInfoClaims" text,
      "expiresAt" timestamptz NOT NULL,
      "createdAt" timestamptz NOT NULL,
      revoked timestamptz,
      "rotatedAt" timestamptz,
      "rotationReplayResponse" text,
      "rotationReplayExpiresAt" timestamptz,
      "authTime" timestamptz,
      confirmation jsonb,
      scopes text NOT NULL
    );
    CREATE INDEX oauth_refresh_tokens_by_client ON oauth_refresh_tokens("clientId");
    CREATE INDEX oauth_refresh_tokens_by_session ON oauth_refresh_tokens("sessionId");
    CREATE INDEX oauth_refresh_tokens_by_user ON oauth_refresh_tokens("userId", "clientId");
    CREATE INDEX oauth_refresh_tokens_by_code ON oauth_refresh_tokens("authorizationCodeId");
    CREATE INDEX oauth_refresh_tokens_by_end ON oauth_refresh_tokens("expiresAt");

    CREATE TABLE oauth_access_tokens (
      id text PRIMARY KEY,
      token text NOT NULL UNIQUE,
      "clientId" text NOT NULL REFERENCES oauth_clients("clientId") ON DELETE CASCADE,
      "sessionId" text REFERENCES sessions(id) ON DELETE SET NULL,
      "userId" text NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      "referenceId" text,
      "authorizationCodeId" text,
      resources text,
      "requestedUserInfoClaims" text,
      "refreshId" text REFERENCES oauth_refresh_tokens(id) ON DELETE CASCADE,
      "expiresAt" timestamptz NOT NULL,
      "createdAt" timestamptz NOT NULL,
      revoked timestamptz,
      confirmation jsonb,
      scopes text NOT NULL
    );
    CREATE INDEX oauth_access_tokens_by_client ON oauth_access_tokens("clientId");
    CREATE INDEX oauth_access_tokens_by_session ON oauth_access_tokens("sessionId");
    CREATE INDEX oauth_access_tokens_by_user ON oauth_access_tokens("userId", "clientId");
    CREATE INDEX oauth_access_tokens_by_code ON oauth_access_tokens("authorizationCodeId");
    CREATE INDEX oauth_access_tokens_by_refresh ON oauth_access_tokens("refreshId");
    CREATE INDEX oauth_access_tokens_by_end ON oauth_access_tokens("expiresAt");

    CREATE TABLE app_calls (
      user_id text PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
      since timestamptz(3) NOT NULL,
      count integer NOT NULL
    );
  `,
};
