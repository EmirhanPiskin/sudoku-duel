-- 002: denemenin aktif süresi (duraklamalar hariç), tek yerde tanımlı
--
-- Duraklatılmışsa saat paused_at'te donar; değilse at_ts'e kadar akar:
--   active = (paused_at ?? at_ts) − started_at − paused_ms
-- at_ts: genelde now() (transaction başlangıcı — aynı istekte tutarlı) ya da finished_at.

CREATE FUNCTION attempt_active_ms(
  started_at TIMESTAMPTZ,
  paused_at  TIMESTAMPTZ,
  paused_ms  BIGINT,
  at_ts      TIMESTAMPTZ
) RETURNS BIGINT
LANGUAGE sql IMMUTABLE PARALLEL SAFE
RETURN GREATEST(
  0,
  floor(extract(epoch FROM (coalesce(paused_at, at_ts) - started_at)) * 1000)::BIGINT - paused_ms
);
