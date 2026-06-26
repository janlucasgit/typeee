-- typeee database schema

CREATE TABLE IF NOT EXISTS users (
  id                   SERIAL PRIMARY KEY,
  username             VARCHAR(40) UNIQUE NOT NULL,
  email                VARCHAR(255) UNIQUE NOT NULL,
  password_hash        VARCHAR(255) NOT NULL,
  verified             BOOLEAN NOT NULL DEFAULT FALSE,
  verify_code          VARCHAR(6),
  verify_code_expires  TIMESTAMPTZ,
  created_at           TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- One row per completed typing test
CREATE TABLE IF NOT EXISTS tests (
  id          SERIAL PRIMARY KEY,
  user_id     INTEGER REFERENCES users(id) ON DELETE CASCADE, -- NULL = anonymous
  wpm         NUMERIC(6,2) NOT NULL,
  raw_wpm     NUMERIC(6,2) NOT NULL,
  accuracy    NUMERIC(5,2) NOT NULL,         -- percent
  duration_ms INTEGER NOT NULL,
  char_count  INTEGER NOT NULL,
  error_count INTEGER NOT NULL,
  mode        VARCHAR(20) NOT NULL DEFAULT 'time', -- time | words | quote
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Per-key performance aggregated for a single test (powers the finger analysis)
CREATE TABLE IF NOT EXISTS key_stats (
  id           SERIAL PRIMARY KEY,
  test_id      INTEGER NOT NULL REFERENCES tests(id) ON DELETE CASCADE,
  key_char     VARCHAR(4) NOT NULL,    -- the character, e.g. 'a', ' '
  finger       VARCHAR(20) NOT NULL,   -- e.g. 'left-index'
  presses      INTEGER NOT NULL,       -- how many times this key was typed
  errors       INTEGER NOT NULL,       -- mistypes on this key
  avg_ms       NUMERIC(8,2) NOT NULL   -- avg time between keystrokes for this key
);

CREATE INDEX IF NOT EXISTS idx_tests_user      ON tests(user_id);
CREATE INDEX IF NOT EXISTS idx_tests_created   ON tests(created_at);
CREATE INDEX IF NOT EXISTS idx_keystats_test   ON key_stats(test_id);
CREATE INDEX IF NOT EXISTS idx_keystats_finger ON key_stats(finger);
