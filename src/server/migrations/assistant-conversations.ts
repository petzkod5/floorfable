import type { Migration } from "./migration.ts";

export const assistantConversations: Migration = {
  name: "assistant-conversations",
  sql: `
    CREATE TABLE assistant_messages (
      user_id text NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      id uuid NOT NULL,
      fable_id uuid NOT NULL REFERENCES fables(id) ON DELETE CASCADE,
      session_id text NOT NULL,
      words text NOT NULL,
      state text NOT NULL DEFAULT 'waiting'
        CHECK (state IN ('waiting', 'asking', 'acting', 'paused', 'done', 'failed', 'stopped')),
      round integer NOT NULL DEFAULT 0,
      calls integer NOT NULL DEFAULT 0,
      calls_allowed integer NOT NULL,
      exchange json NOT NULL,
      wanted json NOT NULL DEFAULT '[]',
      steps json NOT NULL DEFAULT '[]',
      answer text,
      problem reading_problem,
      claim uuid UNIQUE,
      lease_until timestamptz(3),
      asked_at timestamptz(3) NOT NULL DEFAULT clock_timestamp(),
      since timestamptz(3) NOT NULL DEFAULT clock_timestamp(),
      PRIMARY KEY (user_id, id),
      CHECK (calls <= calls_allowed),
      CHECK ((state = 'done') = (answer IS NOT NULL)),
      CHECK ((state = 'failed') = (problem IS NOT NULL)),
      CHECK ((claim IS NULL) = (lease_until IS NULL)),
      CHECK (state <> 'asking' OR claim IS NOT NULL),
      CHECK (claim IS NULL OR state IN ('asking', 'stopped'))
    );
    CREATE INDEX assistant_messages_by_fable ON assistant_messages(fable_id, asked_at);
    CREATE INDEX waiting_assistant_messages ON assistant_messages(since) WHERE state = 'waiting';
    ALTER TABLE claude_calls DROP CONSTRAINT claude_calls_feature_check;
    ALTER TABLE claude_calls ADD CONSTRAINT claude_calls_feature_check
      CHECK (feature IN ('plan-search', 'plan-reading', 'second-look', 'read-again', 'design', 'assistant'));
  `,
};
