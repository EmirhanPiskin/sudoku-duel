# Yayına alma — Vercel + Neon

Uygulama Vercel'de (Frankfurt, `fra1`), veritabanı Neon'da (Frankfurt). İkisi de ücretsiz katman.
Hesap/giriş adımlarını sen yaparsın; kod tarafı hazır.

## 1. Neon — veritabanı

Neon = internette duran bir PostgreSQL. Bilgisayarındaki Postgres'in aynısı, sadece Vercel'den erişilebilir.
(Neon'un ekranları zamanla değişebilir; düğme adları biraz farklıysa en yakın karşılığını seç.)

### 1a. Hesap ve proje

1. https://neon.tech → **Sign up** → **Continue with GitHub** (Vercel'de de GitHub kullanacağız, tek hesap yeter).
2. Hesap açılınca "Create project" formu gelir (gelmezse sol üstten **New Project**):
   - **Project name:** `sudoku-duel`
   - **Postgres version:** varsayılan neyse kalsın (14 ve üstü yeterli)
   - **Cloud provider:** AWS
   - **Region:** **AWS Europe Central 1 (Frankfurt)** — önemli: Vercel de Frankfurt'ta olacak
   - "Neon Auth" vb. ek seçenekler varsa **kapalı** bırak (kendi girişimiz var)
3. **Create project**. Neon otomatik olarak `neondb` adlı bir veritabanı ve `neondb_owner` adlı bir kullanıcı açar —
   bunları kullanacağız, ayrıca bir şey oluşturma.

### 1b. İki bağlantı adresi

Proje panelinde sağ üstteki **Connect** düğmesi → "Connect to your database" penceresi:

- Branch `production` (ya da `main`), Database `neondb`, Role `neondb_owner` — varsayılanlar doğru.
- Şifre `****` görünüyorsa **Show password**'e bas ya da kopyala düğmesini kullan (yıldızlı hâli işe yaramaz).
- **Connection pooling** anahtarı:
  - **Açık** → adreste `-pooler` geçer → bu **POOLED** adres. Uygulama (Vercel) bunu kullanacak.
  - **Kapalı** → `-pooler` yok → bu **DIRECT** adres. Sadece bilgisayarından çalıştıracağın betikler için.

İkisini de kopyala. Şuna benzerler (senin değerlerin farklı olur):

```
POOLED:  postgresql://neondb_owner:ŞİFRE@ep-xxxx-yyyy-pooler.eu-central-1.aws.neon.tech/neondb?sslmode=require&channel_binding=require
DIRECT:  postgresql://neondb_owner:ŞİFRE@ep-xxxx-yyyy.eu-central-1.aws.neon.tech/neondb?sslmode=require&channel_binding=require
```

Adresleri olduğu gibi kullan, sonlarındaki `?sslmode=...` kısmını silme. Bu adresler veritabanının şifresini
içerir: bir yere kaydet (şifre yöneticisi ya da geçici bir not), kimseyle/sohbete yapıştırma.

> Neon'un ücretsiz katmanında veritabanı ~5 dk kullanılmayınca uyur; uyandıktan sonraki ilk istek ~1 sn sürer. Normal.

## 2. Şema, bulmacalar, kullanıcılar — kendi bilgisayarından

Neon'daki veritabanı şu an bomboş. Tabloları kuracak, 150 bulmacayı yükleyecek ve ikinizi ekleyeceğiz.
Bunu **VS Code'un kendi terminalinde** yap (menü: **Terminal → New Terminal**, PowerShell açılır) — Claude Code'un
`!` satırında değil: orada her komut ayrı bir kabukta çalıştığı için aşağıdaki ayar bir sonraki komuta taşınmaz,
`user:create` da şifreyi soramaz.

Komutları **tek tek, aynı terminal penceresinde** çalıştır:

```powershell
cd C:\Users\emirh\Desktop\sudoku

# 1) Bu terminal penceresine "betikler Neon'a bağlansın" de — tırnak içine DIRECT adresi yapıştır
$env:DATABASE_URL_UNPOOLED = "postgresql://neondb_owner:...@ep-xxxx-yyyy.eu-central-1.aws.neon.tech/neondb?sslmode=require&channel_binding=require"

# 2) Tabloları kur
npm run db:migrate
```

Beklenen çıktı — **ilk satır Neon adresi olmalı, `localhost` DEĞİL**:

```
→ ep-xxxx-yyyy.eu-central-1.aws.neon.tech/neondb
✓ 001_init.sql
✓ 002_attempt_active_ms.sql
✓ 003_puzzle_reveals.sql
✓ 004_attempt_move_times.sql
✓ 005_attempt_cell_times.sql
✓ 006_notifications.sql
6 migration uygulandı.
```

İlk satırda `localhost` yazıyorsa dur: 1. komut bu pencerede çalışmamış demektir (yeni pencere açtıysan tekrar çalıştır).

```powershell
# 3) 150 bulmacayı yükle   →  "Bulmacalar: easy 50, medium 50, hard 50"
npm run db:seed

# 4) Kullanıcılar — her biri "Şifre:" diye sorar, yaz ve Enter (yazarken ekranda görünür, normal)
npm run user:create -- emirhan "Emirhan"     # → "Eklendi: emirhan (id 1)"
npm run user:create -- belinay "Belinay"     # → "Eklendi: belinay (id 2)"

# 5) Bu pencereyi yerel geliştirmeye geri döndür (ya da terminali kapat)
Remove-Item Env:DATABASE_URL_UNPOOLED
```

Belinay'ın şifresini sen belirliyorsun; sonra ona söylersin (o isterse aynı komutla değiştiririz).
Kullanıcı adı küçük harf/rakam/alt çizgi, 3–24 karakter; görünen ad ("Belinay") serbest.

Kontrol: Neon panelinde soldan **Tables** → `puzzles` tablosunda 150, `users` tablosunda 2 satır görmelisin.

### Hata alırsan

| Mesaj | Sebep / çözüm |
|---|---|
| İlk satır `→ localhost/sudoku_duel` | `$env:...` satırı bu pencerede çalışmamış — tekrar çalıştır |
| `password authentication failed` | Şifre yıldızlı (`****`) kopyalanmış — Neon'da Show password / kopyala düğmesi |
| `getaddrinfo ENOTFOUND` | Adres eksik kopyalanmış — baştan sona tekrar kopyala |
| `db:migrate` uzun süre bekliyor | Yanlışlıkla POOLED adres verilmiş — DIRECT (`-pooler` olmayan) kullan |
| `relation "puzzles" does not exist` (seed'de) | Önce `db:migrate` başarılı olmalı |

Bir komutu iki kez çalıştırmak sorun değil: migrate "Şema güncel." der, seed var olan bulmacalara dokunmaz,
`user:create` aynı kullanıcıda şifreyi günceller.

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

### Import "The repository couldn't be found" derse → Vercel CLI

Bizde böyle oldu (GitHub izni doğru, başka projeler import edilebiliyor olmasına rağmen). Git'siz yükleme:

```powershell
npx vercel@latest login     # GitHub ile
npx vercel@latest           # ilk kurulum: proje adı sudoku-duel, dizin ./, ayarlara dokunma (önizleme yüklemesi)
# → vercel.com'da Settings → Environment Variables'a yukarıdaki 4 değişken (Production + Preview)
npx vercel@latest --prod    # canlıya çıkış — sonraki her güncellemede de bu komut
```

`.vercelignore` yerel `.env*` dosyalarının yüklenmesini engeller. Canlı adres: **https://whoisbettersudokuplayer.vercel.app** (eski `sudoku-duel-five.vercel.app` buraya yönlenir)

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
