-- 005: takılma haritası — denemede hücre başına harcanan aktif süre
--
-- İki hamle arasındaki süre SONRAKİ hamlenin hücresine yazılır: o hücreye bir şey yazmadan/not almadan
-- önce düşünülen süre. İlk hamle denemenin başından sayılır. Hint hamlesinde, hint'e basmadan önceki süre
-- (takılınan süre) o hücreye gider. Son hamleden "Bitir"e kadarki süre hiçbir hücreye yazılmaz.
-- Otomatik not temizlikleri ana hamleyle aynı anda olduğu için 0 ms alır.

CREATE VIEW attempt_cell_times AS
SELECT attempt_id,
       cell,
       sum(dt)::int  AS ms,
       count(*)::int AS moves
  FROM (SELECT attempt_id, cell,
               active_ms - coalesce(LAG(active_ms) OVER (PARTITION BY attempt_id ORDER BY seq), 0) AS dt
          FROM attempt_move_times) d
 GROUP BY attempt_id, cell;
