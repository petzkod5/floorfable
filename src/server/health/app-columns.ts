import type { AppTables } from "../app-tables.ts";
import type { ColumnsOf } from "./columns-of.ts";

export const APP_COLUMNS: ColumnsOf<AppTables> = {
  oauth_clients: {
    id: true,
    clientId: true,
    clientSecret: true,
    name: true,
    redirectUris: true,
    createdAt: true,
    updatedAt: true,
  },
  oauth_consents: {
    id: true,
    clientId: true,
    userId: true,
    scopes: true,
    createdAt: true,
    updatedAt: true,
  },
  oauth_access_tokens: {
    id: true,
    token: true,
    clientId: true,
    userId: true,
    scopes: true,
    confirmation: true,
    revoked: true,
    createdAt: true,
    expiresAt: true,
  },
  oauth_refresh_tokens: {
    id: true,
    token: true,
    clientId: true,
    userId: true,
    scopes: true,
    confirmation: true,
    revoked: true,
    createdAt: true,
    expiresAt: true,
  },
  app_calls: {
    user_id: true,
    since: true,
    count: true,
  },
};
