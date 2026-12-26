import type { Migration } from "./migration.ts";

export const initial: Migration = {
  name: "initial",
  sql: `
    CREATE TABLE users (
      id text PRIMARY KEY,
      name text NOT NULL,
      email text NOT NULL UNIQUE,
      "emailVerified" boolean NOT NULL,
      image text,
      "createdAt" timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
      "updatedAt" timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
      is_admin boolean NOT NULL DEFAULT false,
      is_blocked boolean NOT NULL DEFAULT false,
      is_exception boolean NOT NULL DEFAULT false,
      last_seen_at timestamptz(3)
    );
    CREATE TABLE sessions (
      id text PRIMARY KEY,
      "expiresAt" timestamptz NOT NULL,
      token text NOT NULL UNIQUE,
      "createdAt" timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
      "updatedAt" timestamptz NOT NULL,
      "ipAddress" text,
      "userAgent" text,
      "userId" text NOT NULL REFERENCES users(id) ON DELETE CASCADE
    );
    CREATE INDEX "sessions_userId_idx" ON sessions("userId");
    CREATE TABLE accounts (
      id text PRIMARY KEY,
      "accountId" text NOT NULL,
      "providerId" text NOT NULL,
      "userId" text NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      "accessToken" text,
      "refreshToken" text,
      "idToken" text,
      "accessTokenExpiresAt" timestamptz,
      "refreshTokenExpiresAt" timestamptz,
      scope text,
      password text,
      "createdAt" timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
      "updatedAt" timestamptz NOT NULL,
      UNIQUE ("providerId", "accountId")
    );
    CREATE INDEX "accounts_userId_idx" ON accounts("userId");
    CREATE TABLE verifications (
      id text PRIMARY KEY,
      identifier text NOT NULL,
      value text NOT NULL,
      "expiresAt" timestamptz NOT NULL,
      "createdAt" timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
      "updatedAt" timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP
    );
    CREATE INDEX verifications_identifier_idx ON verifications(identifier);
    CREATE TABLE rate_limits (
      id text PRIMARY KEY,
      key text NOT NULL UNIQUE,
      count integer NOT NULL,
      "lastRequest" bigint NOT NULL
    );

    CREATE TABLE password_tries (
      person text NOT NULL,
      kind text NOT NULL CHECK (kind IN ('password', 'email')),
      count integer NOT NULL,
      since timestamptz(3) NOT NULL,
      PRIMARY KEY (person, kind)
    );
    CREATE INDEX password_tries_by_age ON password_tries(since);
    CREATE TABLE settings (
      name text PRIMARY KEY,
      value text NOT NULL
    );
    INSERT INTO settings (name, value) VALUES ('new_accounts', 'invited'), ('sign_in', 'on');
    CREATE TABLE invites (
      id uuid PRIMARY KEY,
      email text NOT NULL,
      sent_by text NOT NULL,
      sent_at timestamptz(3) NOT NULL,
      expires_at timestamptz(3) NOT NULL,
      outcome text CHECK (outcome IN ('used', 'replaced', 'cancelled')),
      account_id text REFERENCES users(id) ON DELETE SET NULL DEFERRABLE INITIALLY DEFERRED,
      made_account boolean NOT NULL DEFAULT false,
      offered_to text REFERENCES users(id) ON DELETE SET NULL
    );
    CREATE UNIQUE INDEX unused_invites ON invites(email) WHERE outcome IS NULL;
    CREATE INDEX invites_by_account ON invites(account_id);
    CREATE INDEX invites_by_offer ON invites(offered_to);
    CREATE TABLE audit_log (
      id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
      at timestamptz(3) NOT NULL,
      admin text NOT NULL,
      action text NOT NULL,
      about text,
      value_before text,
      value_after text,
      signed_out integer
    );
    CREATE INDEX audit_log_by_time ON audit_log(at DESC, id DESC);

    CREATE TABLE fables (
      id uuid PRIMARY KEY,
      user_id text NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      title text NOT NULL,
      settings json NOT NULL,
      roof json,
      revision bigint NOT NULL,
      last_save uuid NOT NULL,
      created_at timestamptz(3) NOT NULL,
      updated_at timestamptz(3) NOT NULL
    );
    CREATE INDEX fables_by_user ON fables(user_id, updated_at DESC);
    CREATE TABLE fable_floors (
      fable_id uuid NOT NULL REFERENCES fables(id) ON DELETE CASCADE,
      position integer NOT NULL,
      name text,
      storey integer NOT NULL,
      plan json NOT NULL,
      arrangement json,
      width double precision NOT NULL,
      height double precision NOT NULL,
      picture bytea NOT NULL,
      picture_type text NOT NULL,
      PRIMARY KEY (fable_id, position)
    );
  `,
};
