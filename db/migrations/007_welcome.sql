-- İlk giriş "hoş geldin" ekranı: bir kez gösterilir (cihazda değil DB'de — iOS'ta Safari ile ana ekran uygulamasının
-- depolaması ayrı, localStorage olsaydı iki kez görünürdü). Var olan kullanıcılar da NULL başlar → herkes bir kez görür.
ALTER TABLE users
  ADD COLUMN welcomed_at TIMESTAMPTZ,
  -- Rakibin bu kullanıcıya bıraktığı kişisel not (hoş geldin ekranının ilk sayfası). CLI ile yazılır, repoya girmez.
  ADD COLUMN welcome_note TEXT CHECK (char_length(welcome_note) <= 1000);
