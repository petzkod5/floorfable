import type { Migration } from "./migration.ts";

export const designs: Migration = {
  name: "designs",
  sql: `
    CREATE TABLE taste_profiles (
      fable_id uuid PRIMARY KEY REFERENCES fables(id) ON DELETE CASCADE,
      answers json NOT NULL,
      designed_with json,
      updated_at timestamptz(3) NOT NULL DEFAULT clock_timestamp()
    );

    CREATE TABLE designs (
      user_id text NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      id uuid NOT NULL,
      session_id text NOT NULL,
      state text NOT NULL DEFAULT 'waiting' CHECK (state IN ('waiting', 'asking', 'done', 'failed', 'cancelled')),
      step text CHECK (step IN ('planning', 'searching', 'arranging', 'correcting')),
      problem text CHECK (problem IN (
        'busy', 'unreachable', 'spend-limit', 'misconfigured', 'declined', 'too-detailed', 'bad-answer',
        'signed-out', 'interrupted', 'catalog-down', 'budget-too-small', 'nothing-suitable', 'nothing-fits',
        'price-limit', 'fable-gone'
      )),
      claim uuid UNIQUE,
      lease_until timestamptz(3),
      asked_at timestamptz(3) NOT NULL DEFAULT clock_timestamp(),
      asking_since timestamptz(3),
      PRIMARY KEY (user_id, id),
      CHECK ((state = 'failed') = (problem IS NOT NULL)),
      CHECK ((claim IS NULL) = (lease_until IS NULL)),
      CHECK (state <> 'asking' OR claim IS NOT NULL),
      CHECK (claim IS NULL OR state IN ('asking', 'cancelled'))
    );
    CREATE UNIQUE INDEX open_designs ON designs(user_id) WHERE state IN ('waiting', 'asking');
    CREATE INDEX designs_by_day ON designs(user_id, asked_at);

    CREATE TABLE design_papers (
      user_id text NOT NULL,
      design_id uuid NOT NULL,
      fable_id uuid NOT NULL REFERENCES fables(id) ON DELETE CASCADE,
      design_order json NOT NULL,
      result json,
      PRIMARY KEY (user_id, design_id),
      FOREIGN KEY (user_id, design_id) REFERENCES designs(user_id, id) ON DELETE CASCADE
    );
    CREATE INDEX design_papers_by_fable ON design_papers(fable_id);
  `,
};
