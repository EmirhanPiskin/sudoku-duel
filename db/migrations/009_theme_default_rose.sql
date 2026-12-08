-- Sitenin varsayılan teması artık günkurusu (Emirhan: "sitenin default teması lilyumlu olsun").
-- Yeni kullanıcılar gül ile başlar; mevcut kullanıcılar da güle geçer (düğmeyle klasiğe dönebilirler).
ALTER TABLE users ALTER COLUMN theme SET DEFAULT 'rose';
UPDATE users SET theme = 'rose';
