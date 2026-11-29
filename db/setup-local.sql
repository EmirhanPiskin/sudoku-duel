-- Yerel geliştirme veritabanını kurar (süper kullanıcıyla, bir kez çalıştırılır; tekrar çalıştırmak güvenli).
--   psql -U postgres -v pw=<.env.local'deki şifre> -f db/setup-local.sql
-- Rol ve veritabanı yoksa oluşturur; rol varsa şifresini .env.local ile eşitler.

SELECT format('CREATE ROLE sudoku LOGIN PASSWORD %L', :'pw')
 WHERE NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'sudoku') \gexec

SELECT format('ALTER ROLE sudoku PASSWORD %L', :'pw') \gexec

-- Windows'ta UTF8 her yerel ayarla uyumlu; template0 ile şablon kaynaklı sürpriz olmasın
SELECT 'CREATE DATABASE sudoku_duel OWNER sudoku ENCODING ''UTF8'' TEMPLATE template0'
 WHERE NOT EXISTS (SELECT FROM pg_database WHERE datname = 'sudoku_duel') \gexec
