type ClientsTable = {
  id: string;
  clientId: string;
  clientSecret: string | null;
  name: string | null;
  redirectUris: string;
  createdAt: Date;
  updatedAt: Date;
};

type ConsentsTable = {
  id: string;
  clientId: string;
  userId: string;
  scopes: string;
  createdAt: Date;
  updatedAt: Date;
};

type TokensTable = {
  id: string;
  token: string;
  clientId: string;
  userId: string;
  scopes: string;
  confirmation: unknown;
  revoked: Date | null;
  createdAt: Date;
  expiresAt: Date;
};

type AppCallsTable = { user_id: string; since: Date; count: number };

export type AppTables = {
  oauth_clients: ClientsTable;
  oauth_consents: ConsentsTable;
  oauth_access_tokens: TokensTable;
  oauth_refresh_tokens: TokensTable;
  app_calls: AppCallsTable;
};
