-- 001: temel şema — kullanıcılar, oturumlar, bulmacalar, denemeler, hamle/olay kayıtları
-- Bulmaca verisi ayrıca: data/seed.sql (npm run db:seed)

-- ─── Kullanıcılar ve oturumlar ────────────────────────────────────────────────

CREATE TABLE users (
  id             BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  username       TEXT NOT NULL UNIQUE CHECK (username ~ '^[a-z0-9_]{3,24}$'),
  display_name   TEXT NOT NULL CHECK (length(display_name) BETWEEN 1 AND 40),
  password_hash  TEXT NOT NULL,
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Çerezde ham token durur; veritabanında yalnızca SHA-256'sı (DB sızsa da oturum çalınamaz)
CREATE TABLE sessions (
  token_hash  BYTEA PRIMARY KEY CHECK (length(token_hash) = 32),
  user_id     BIGINT NOT NULL REFERENCES users ON DELETE CASCADE,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  expires_at  TIMESTAMPTZ NOT NULL,
  CHECK (expires_at > created_at)
);
CREATE INDEX sessions_user_id_idx ON sessions (user_id);

-- ─── Bulmacalar ───────────────────────────────────────────────────────────────

CREATE TABLE puzzles (
  id                 INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  difficulty         TEXT     NOT NULL CHECK (difficulty IN ('easy', 'medium', 'hard')),
  number             SMALLINT NOT NULL CHECK (number > 0),
  seed               INTEGER  NOT NULL,
  givens             CHAR(81) NOT NULL UNIQUE CHECK (givens ~ '^[0-9]{81}$'),
  solution           CHAR(81) NOT NULL CHECK (solution ~ '^[1-9]{81}$'),
  given_count        SMALLINT NOT NULL CHECK (given_count BETWEEN 17 AND 80),
  score              INTEGER  NOT NULL,
  hardest_technique  TEXT,
  techniques         JSONB    NOT NULL DEFAULT '{}',
  created_at         TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (difficulty, number)
);

-- ─── Denemeler ────────────────────────────────────────────────────────────────
-- Süre tamamen sunucu saatine dayanır. Aktif süre:
--   (bitiş ya da şimdi) − started_at − paused_ms − (sürmekte olan duraklama)
-- paused_at/paused_ms anlık durumu O(1) okumak içindir; olayların kendisi attempt_events'te.

CREATE TABLE attempts (
  id                 BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id            BIGINT  NOT NULL REFERENCES users ON DELETE CASCADE,
  puzzle_id          INTEGER NOT NULL REFERENCES puzzles,
  status             TEXT    NOT NULL DEFAULT 'in_progress' CHECK (status IN ('in_progress', 'solved')),
  is_first_attempt   BOOLEAN NOT NULL,
  started_at         TIMESTAMPTZ NOT NULL DEFAULT now(),
  paused_at          TIMESTAMPTZ,                       -- NULL değilse şu an duraklatılmış
  paused_ms          BIGINT   NOT NULL DEFAULT 0 CHECK (paused_ms >= 0),  -- biten duraklamaların toplamı
  finished_at        TIMESTAMPTZ,
  duration_ms        INTEGER  CHECK (duration_ms >= 0), -- aktif süre, bitişte yazılır
  hints_used         SMALLINT NOT NULL DEFAULT 0 CHECK (hints_used >= 0),
  failed_checks      SMALLINT NOT NULL DEFAULT 0 CHECK (failed_checks >= 0),
  final_time_ms      INTEGER GENERATED ALWAYS AS (duration_ms + hints_used * 30000) STORED,
  opponent_revealed  BOOLEAN NOT NULL DEFAULT false,

  -- Durum tutarlılığı: çözülmüşse bitiş bilgileri dolu ve duraklama yok; sürüyorsa bitiş boş
  CONSTRAINT attempts_status_consistent CHECK (
    (status = 'in_progress' AND finished_at IS NULL AND duration_ms IS NULL)
    OR
    (status = 'solved' AND finished_at IS NOT NULL AND duration_ms IS NOT NULL AND paused_at IS NULL)
  ),
  CHECK (finished_at IS NULL OR finished_at >= started_at),
  CHECK (paused_at IS NULL OR paused_at >= started_at)
);

-- Kullanıcı başına bulmaca başına tek "ilk deneme" (sıralamaya giren)
CREATE UNIQUE INDEX attempts_one_first_idx
  ON attempts (user_id, puzzle_id) WHERE is_first_attempt;

-- Aynı bulmacada aynı anda tek açık deneme (sayfa yenilenince aynı deneme devam eder)
CREATE UNIQUE INDEX attempts_one_open_idx
  ON attempts (user_id, puzzle_id) WHERE status = 'in_progress';

-- Sıralama sorguları için: bulmaca başına çözülmüş ilk denemeler, süreye göre
CREATE INDEX attempts_leaderboard_idx
  ON attempts (puzzle_id, final_time_ms) WHERE is_first_attempt AND status = 'solved';

-- ─── Hamle kaydı (ghost / replay / heatmap bunu okur) ─────────────────────────

CREATE TABLE attempt_moves (
  attempt_id  BIGINT   NOT NULL REFERENCES attempts ON DELETE CASCADE,
  seq         INTEGER  NOT NULL CHECK (seq >= 1),
  cell        SMALLINT NOT NULL CHECK (cell BETWEEN 0 AND 80),
  value       SMALLINT NOT NULL CHECK (value BETWEEN 0 AND 9),  -- 0 = sil
  is_note     BOOLEAN  NOT NULL DEFAULT false,                  -- aday rakam aç/kapa
  by_hint     BOOLEAN  NOT NULL DEFAULT false,                  -- hint'in yazdığı rakam
  server_ts   TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (attempt_id, seq),
  CHECK (NOT (is_note AND by_hint)),
  CHECK (NOT (is_note AND value = 0))
);

-- ─── Olay kaydı ───────────────────────────────────────────────────────────────

CREATE TABLE attempt_events (
  id          BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  attempt_id  BIGINT NOT NULL REFERENCES attempts ON DELETE CASCADE,
  type        TEXT   NOT NULL CHECK (type IN ('pause', 'resume', 'hint', 'check_failed', 'reveal_opponent')),
  server_ts   TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX attempt_events_attempt_idx ON attempt_events (attempt_id, server_ts);

-- ─── Görünümler ───────────────────────────────────────────────────────────────

-- Bulmaca başına sıralama: yalnızca ilk deneme; eşitlikte önce bitiren önde
CREATE VIEW puzzle_leaderboard AS
SELECT
  a.puzzle_id,
  a.user_id,
  a.id AS attempt_id,
  a.final_time_ms,
  a.duration_ms,
  a.hints_used,
  a.opponent_revealed,
  a.finished_at,
  RANK() OVER (PARTITION BY a.puzzle_id ORDER BY a.final_time_ms, a.finished_at) AS rank
FROM attempts a
WHERE a.is_first_attempt AND a.status = 'solved';
