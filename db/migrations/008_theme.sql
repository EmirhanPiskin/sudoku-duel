-- Görünüm teması: 'classic' (mavi/turuncu) | 'rose' (günkurusu + lilyum). Tercih DB'de: iOS'ta Safari ile ana ekran
-- uygulamasının depolaması ayrı, cihazda tutulsa iki kez seçmek gerekirdi. TEXT + CHECK (enum değil, kolay genişlesin).
ALTER TABLE users
  ADD COLUMN theme TEXT NOT NULL DEFAULT 'classic' CHECK (theme IN ('classic', 'rose'));

-- Sürpriz: Belinay ilk girdiğinde tema hazır (kullanıcı yoksa etkisiz). Ayarlardan herkes değiştirebilir.
UPDATE users SET theme = 'rose' WHERE username = 'belinay';
