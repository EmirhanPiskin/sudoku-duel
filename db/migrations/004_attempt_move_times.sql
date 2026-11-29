-- 004: her hamlenin denemedeki aktif zamanı (duraklamalar hariç) — ghost, replay ve heatmap bunu okur
--
-- Duraklama aralıkları attempt_events'teki pause → sonraki resume eşlemesinden çıkar (LEAD).
-- Bir hamlenin aktif zamanı:
--   (server_ts − started_at) − hamleden önce başlamış duraklamaların hamleye kadarki kısmı
-- Duraklarken hamle kabul edilmez; otomatik duraklatmada hamleler + pause aynı transaction'da olduğu için
-- aynı server_ts'i taşır ve "p_start < server_ts" koşulu o duraklamayı haklı olarak saymaz.
-- Yuvarlama resume'daki paused_ms birikimiyle aynı (aralık başına floor), yani son hamle ≈ duration_ms.
--
-- hints_so_far: bu hamle dahil o ana kadarki hint sayısı (ekrandaki süre = active_ms + hints_so_far × 30 sn).

CREATE VIEW attempt_move_times AS
WITH pause_spans AS (
  SELECT e.attempt_id,
         e.server_ts AS p_start,
         CASE WHEN e.next_type = 'resume' THEN e.next_ts END AS p_end  -- NULL = hâlâ duraklatılmış
    FROM (SELECT attempt_id, type, server_ts,
                 LEAD(type)      OVER w AS next_type,
                 LEAD(server_ts) OVER w AS next_ts
            FROM attempt_events
           WHERE type IN ('pause', 'resume')
          WINDOW w AS (PARTITION BY attempt_id ORDER BY server_ts, id)) e
   WHERE e.type = 'pause'
)
SELECT m.attempt_id,
       m.seq,
       m.cell,
       m.value,
       m.is_note,
       m.by_hint,
       m.server_ts,
       (floor(extract(epoch FROM (m.server_ts - a.started_at)) * 1000)::bigint
        - coalesce((
            SELECT sum(floor(extract(epoch FROM (least(coalesce(p.p_end, m.server_ts), m.server_ts) - p.p_start)) * 1000))
              FROM pause_spans p
             WHERE p.attempt_id = m.attempt_id AND p.p_start < m.server_ts
          ), 0)::bigint
       ) AS active_ms,
       (count(*) FILTER (WHERE m.by_hint) OVER (PARTITION BY m.attempt_id ORDER BY m.seq))::int AS hints_so_far
  FROM attempt_moves m
  JOIN attempts a ON a.id = m.attempt_id;
