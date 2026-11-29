-- 006: bildirimler — uygulama içi "Yenilikler" + Web Push abonelikleri
--
-- Olay: biri bir bulmacayı İLK denemede çözünce diğer herkese bir bildirim satırı. Bunu trigger açar —
-- çözüm hangi kod yolundan gelirse gelsin kural tek yerde. Mesaj metni SAKLANMAZ, okunurken üretilir
-- (src/server/notifications.ts): alıcı sonradan bulmacayı çözerse "senin sıran" yerine düello sonucu görünür,
-- rakip süresi de görünürlük kuralına (çözdüm ya da göz açtım) okunduğu anda uyar.

CREATE TABLE notifications (
  id          BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id     BIGINT  NOT NULL REFERENCES users ON DELETE CASCADE,     -- alıcı
  type        TEXT    NOT NULL CHECK (type IN ('rival_solved')),
  actor_id    BIGINT  NOT NULL REFERENCES users ON DELETE CASCADE,     -- olayı yapan
  puzzle_id   INTEGER NOT NULL REFERENCES puzzles,
  attempt_id  BIGINT  NOT NULL REFERENCES attempts ON DELETE CASCADE,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  read_at     TIMESTAMPTZ,
  CHECK (user_id <> actor_id),
  UNIQUE (user_id, type, attempt_id)
);
CREATE INDEX notifications_user_idx   ON notifications (user_id, id DESC);
CREATE INDEX notifications_unread_idx ON notifications (user_id) WHERE read_at IS NULL;

CREATE FUNCTION notify_rival_solved() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  -- "Rakipler" = diğer tüm kullanıcılar (standings.ts ile aynı kapsam)
  INSERT INTO notifications (user_id, type, actor_id, puzzle_id, attempt_id)
  SELECT u.id, 'rival_solved', NEW.user_id, NEW.puzzle_id, NEW.id
    FROM users u
   WHERE u.id <> NEW.user_id
  ON CONFLICT DO NOTHING;
  RETURN NEW;
END $$;

CREATE TRIGGER attempts_notify_solved
  AFTER UPDATE OF status ON attempts
  FOR EACH ROW
  WHEN (NEW.status = 'solved' AND OLD.status IS DISTINCT FROM 'solved' AND NEW.is_first_attempt)
  EXECUTE FUNCTION notify_rival_solved();

-- Web Push abonelikleri: tarayıcı/cihaz başına bir satır. endpoint push servisinin adresi (tekil).
CREATE TABLE push_subscriptions (
  id               BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id          BIGINT NOT NULL REFERENCES users ON DELETE CASCADE,
  endpoint         TEXT   NOT NULL UNIQUE CHECK (endpoint ~ '^https://'),
  p256dh           TEXT   NOT NULL,
  auth             TEXT   NOT NULL,
  user_agent       TEXT,
  created_at       TIMESTAMPTZ NOT NULL DEFAULT now(),
  last_success_at  TIMESTAMPTZ
);
CREATE INDEX push_subscriptions_user_idx ON push_subscriptions (user_id);
