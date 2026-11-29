# Yayına alma — Vercel + Neon

Uygulama Vercel'de (Frankfurt, `fra1`), veritabanı Neon'da (Frankfurt). İkisi de ücretsiz katman.
Hesap/giriş adımlarını sen yaparsın; kod tarafı hazır.

## 1. Neon — veritabanı

1. https://neon.tech → GitHub ile kaydol → **New project**
   - Ad: `sudoku-duel` · Postgres sürümü: en yenisi · Bölge: **AWS Europe Central 1 (Frankfurt)**
2. Proje panelinde **Connect** → iki bağlantı adresini kopyala:
   - **Pooled** (host'ta `-pooler` geçer) → uygulama kullanır (`DATABASE_URL`)
   - **Direct** ("Connection pooling" kapalıyken görünen) → yalnızca betikler (`DATABASE_URL_UNPOOLED`)

## 2. Şema, bulmacalar, kullanıcılar — kendi bilgisayarından

Kendi terminalinde (PowerShell) — `user:create` şifre soracağı için Claude Code'un `!` satırında değil:

```powershell
cd C:\Users\emirh\Desktop\sudoku
$env:DATABASE_URL_UNPOOLED = "<Neon direct adresi>"
npm run db:migrate          # ilk satır "→ ep-....neon.tech/neondb" olmalı (localhost DEĞİL)
npm run db:seed             # Bulmacalar: easy 50, medium 50, hard 50
npm run user:create -- emirhan "Emirhan"
npm run user:create -- belinay "Belinay"
Remove-Item Env:DATABASE_URL_UNPOOLED   # yerel çalışmaya dön
```

Her betik bağlandığı sunucuyu ilk satırda yazar — canlıyla yereli karıştırmamak için kontrol et.

## 3. GitHub — kod

1. https://github.com/new → ad `sudoku-duel`, **Private**, README/gitignore EKLEME (depo boş olmalı)
2. Terminalde:

```powershell
git remote add origin https://github.com/<kullanıcı-adın>/sudoku-duel.git
git push -u origin main
```

## 4. Vercel — uygulama

1. https://vercel.com → GitHub ile kaydol → **Add New… → Project** → `sudoku-duel` deposunu **Import**
2. Framework otomatik "Next.js" gelir; ayarlara dokunma. **Environment Variables**:

   | Ad | Değer |
   |---|---|
   | `DATABASE_URL` | Neon **pooled** adresi |
   | `VAPID_PUBLIC_KEY` | `.env.local`'deki ile **aynı** |
   | `VAPID_PRIVATE_KEY` | `.env.local`'deki ile **aynı** |
   | `VAPID_SUBJECT` | `mailto:<kendi e-postan>` (push servisleri sorun olursa buraya yazar) |

3. **Deploy**. Bitince `https://sudoku-duel-xxxx.vercel.app` gibi bir adres verir.

Bölge `vercel.json`'da `fra1` — veritabanıyla aynı şehir, her hamle isteği birkaç sorgu yaptığı için önemli.
Bundan sonra `main`'e her `git push` otomatik yayına çıkar.

## 5. Kontrol

- Adresi aç → giriş yap → bir bulmaca aç, birkaç rakam yaz, sayfayı yenile (tahta ve süre korunmalı).
- 🔔 → Yenilikler → **Aç** → izin ver → **Test** → bildirim gelmeli.

## 6. Belinay'ın iPhone'u

Web Push iPhone'da yalnızca **Ana Ekrana Eklenmiş** uygulamada ve **iOS 16.4+**'te çalışır.

1. Linki **Safari**'de aç (Chrome değil — iPhone'da ana ekrana ekleme Safari'den)
2. Alttaki **Paylaş** (kare + yukarı ok) → **Ana Ekrana Ekle** → Ekle
3. Ana ekrandaki **Düello** ikonundan aç (artık adres çubuğu yok, tam ekran)
4. Giriş yap → 🔔 → **Aç** → izin ver → **Test**

İzin bir kez reddedilirse uygulama tekrar soramaz: Ayarlar → Bildirimler → Düello'dan açılır.

## Sonradan

- **Yeni migration:** `db/migrations/NNN_ad.sql` ekle → push → canlı için 2. adımdaki gibi `npm run db:migrate`
  (Vercel build'i migration çalıştırmaz; şemayı önce güncelle, sonra kodu yayına al).
- **Şifre sıfırlama / yeni kullanıcı:** 2. adımdaki `user:create` (aynı kullanıcı adı = şifre güncelleme, oturumları kapatır).
- **VAPID anahtarlarını değiştirme** — tüm cihazların aboneliği geçersiz olur, herkes 🔔 → Aç'a yeniden basmalı.
