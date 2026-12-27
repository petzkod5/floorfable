import type { Migration } from "./migration.ts";

export const readings: Migration = {
  name: "readings",
  sql: `
    CREATE DOMAIN reading_problem AS text CHECK (VALUE IN (
      'busy', 'unreachable', 'spend-limit', 'misconfigured', 'declined', 'too-detailed',
      'bad-answer', 'unusable-plan', 'unreadable-picture', 'signed-out', 'interrupted'
    ));

    CREATE TABLE answers (
      id uuid PRIMARY KEY,
      user_id text NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      question_id uuid NOT NULL,
      key text NOT NULL,
      content json NOT NULL,
      asked_at timestamptz(3) NOT NULL,
      is_reusable boolean NOT NULL
    );
    CREATE INDEX answers_by_key ON answers(user_id, key, asked_at DESC);

    CREATE TABLE questions (
      id uuid PRIMARY KEY,
      user_id text NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      kind text NOT NULL CHECK (kind IN ('search', 'floor', 'again')),
      key text,
      state text NOT NULL DEFAULT 'waiting' CHECK (state IN ('waiting', 'asking', 'done', 'failed', 'cancelled')),
      look integer NOT NULL DEFAULT 1 CHECK (look IN (1, 2)),
      first_answer_id uuid REFERENCES answers(id) DEFERRABLE INITIALLY DEFERRED,
      problem reading_problem,
      claim uuid UNIQUE,
      lease_until timestamptz(3),
      asking_since timestamptz(3),
      CHECK (kind = 'search' OR key IS NOT NULL),
      CHECK ((state = 'failed') = (problem IS NOT NULL)),
      CHECK ((claim IS NULL) = (lease_until IS NULL)),
      CHECK (state <> 'asking' OR claim IS NOT NULL),
      CHECK (claim IS NULL OR state IN ('asking', 'cancelled'))
    );
    CREATE UNIQUE INDEX open_floor_questions ON questions(user_id, key)
      WHERE kind = 'floor' AND state IN ('waiting', 'asking');
    CREATE INDEX questions_by_user ON questions(user_id);
    CREATE INDEX questions_by_first_answer ON questions(first_answer_id);
    CREATE INDEX waiting_questions ON questions(id) WHERE state = 'waiting';

    CREATE TABLE claude_calls (
      id uuid PRIMARY KEY,
      user_id text REFERENCES users(id) ON DELETE SET NULL,
      question_id uuid NOT NULL,
      model text NOT NULL,
      asked_at timestamptz(3) NOT NULL DEFAULT clock_timestamp(),
      claim uuid UNIQUE,
      lease_until timestamptz(3),
      input_tokens integer,
      cached_tokens integer,
      output_tokens integer,
      dollars double precision,
      CHECK (num_nonnulls(input_tokens, cached_tokens, output_tokens, dollars) IN (0, 4)),
      CHECK ((claim IS NULL) = (lease_until IS NULL))
    );
    CREATE INDEX claude_calls_by_user ON claude_calls(user_id, asked_at);
    CREATE INDEX claude_calls_by_question ON claude_calls(question_id);

    CREATE TABLE readings (
      user_id text NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      id uuid NOT NULL,
      kind text CHECK (kind IN ('search', 'home')),
      title text,
      roof json,
      fable_id uuid,
      asked_at timestamptz(3) NOT NULL DEFAULT clock_timestamp(),
      ended_at timestamptz(3),
      PRIMARY KEY (user_id, id),
      CHECK ((ended_at IS NULL) = (kind IS NOT NULL)),
      CHECK (ended_at IS NULL OR num_nonnulls(title, roof, fable_id) = 0),
      CHECK (kind <> 'home' OR title IS NOT NULL)
    );

    CREATE TABLE reading_tasks (
      user_id text NOT NULL,
      reading_id uuid NOT NULL,
      position integer NOT NULL,
      kind text NOT NULL CHECK (kind IN ('search', 'floor', 'again')),
      name text,
      storey integer,
      state text NOT NULL DEFAULT 'waiting' CHECK (state IN ('waiting', 'preparing', 'prepared', 'done', 'failed')),
      problem reading_problem,
      try_number integer NOT NULL DEFAULT 1,
      session_id text NOT NULL,
      upload_id uuid REFERENCES pictures(id) DEFERRABLE INITIALLY DEFERRED,
      picture_id uuid REFERENCES pictures(id) DEFERRABLE INITIALLY DEFERRED,
      question_id uuid REFERENCES questions(id) DEFERRABLE INITIALLY DEFERRED,
      answer_id uuid REFERENCES answers(id) DEFERRABLE INITIALLY DEFERRED,
      in_fable boolean NOT NULL DEFAULT false,
      claim uuid UNIQUE,
      lease_until timestamptz(3),
      waiting_since timestamptz(3) NOT NULL DEFAULT clock_timestamp(),
      preparing_since timestamptz(3),
      prepared_at timestamptz(3),
      PRIMARY KEY (user_id, reading_id, position),
      FOREIGN KEY (user_id, reading_id) REFERENCES readings(user_id, id) ON DELETE CASCADE,
      CHECK (kind = 'search' OR (name IS NOT NULL AND storey IS NOT NULL)),
      CHECK (kind = 'search' OR state NOT IN ('prepared', 'done') OR picture_id IS NOT NULL),
      CHECK ((state = 'preparing') = (claim IS NOT NULL)),
      CHECK ((claim IS NULL) = (lease_until IS NULL)),
      CHECK ((state = 'failed') = (problem IS NOT NULL)),
      CHECK (state <> 'prepared' OR question_id IS NOT NULL),
      CHECK (state <> 'done' OR answer_id IS NOT NULL)
    );
    CREATE INDEX unfinished_tasks ON reading_tasks(user_id, reading_id)
      WHERE state IN ('waiting', 'preparing', 'prepared');
    CREATE INDEX reading_tasks_by_upload ON reading_tasks(upload_id);
    CREATE INDEX reading_tasks_by_picture ON reading_tasks(picture_id);
    CREATE INDEX reading_tasks_by_question ON reading_tasks(question_id);
    CREATE INDEX reading_tasks_by_answer ON reading_tasks(answer_id);

    CREATE TABLE task_pages (
      user_id text NOT NULL,
      reading_id uuid NOT NULL,
      position integer NOT NULL,
      page integer NOT NULL,
      upload_id uuid NOT NULL REFERENCES pictures(id) DEFERRABLE INITIALLY DEFERRED,
      PRIMARY KEY (user_id, reading_id, position, page),
      FOREIGN KEY (user_id, reading_id, position)
        REFERENCES reading_tasks(user_id, reading_id, position) ON DELETE CASCADE
    );
    CREATE INDEX task_pages_by_upload ON task_pages(upload_id);

    CREATE TABLE worker_seen (
      is_only_row boolean PRIMARY KEY DEFAULT true CHECK (is_only_row),
      at timestamptz(3) NOT NULL
    );
    INSERT INTO worker_seen (at) VALUES ('epoch');
  `,
};
