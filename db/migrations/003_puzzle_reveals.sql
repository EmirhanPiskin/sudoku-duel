-- 003: göz ikonu — kullanıcı bir bulmacada rakip süresini açtı mı?
--
-- Rakip süresi kuralı (sunucuda uygulanır, bkz. src/server/standings.ts):
--   o bulmacayı kendim çözdüysem ya da burada bir satırım varsa görünür, aksi hâlde gizli.
-- Açmak kalıcıdır (görülen geri görülmemiş olmaz). İlk deneme sürerken açılırsa
-- attempts.opponent_revealed = true olur ve attempt_events'e 'reveal_opponent' düşer.

CREATE TABLE puzzle_reveals (
  user_id      BIGINT  NOT NULL REFERENCES users ON DELETE CASCADE,
  puzzle_id    INTEGER NOT NULL REFERENCES puzzles,
  revealed_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, puzzle_id)
);
