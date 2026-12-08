# Sudoku Düello — proje notları

Emirhan'ın kendisi ve bir arkadaşıyla aynı sudokular üzerinde kapışmak için geliştirdiği uygulama.
Şimdilik **2 kişilik**; ileride geniş kitleye açılabilir, o yüzden veri modeli genişlemeye açık tutulmalı
(ör. grup/lig sistemi sonradan eklenebilsin) ama bugün için gereksiz karmaşıklık eklenmemeli.

Konuşma dili Türkçe; kod içi yorumlar da Türkçe. Tanımlayıcılar (değişken, fonksiyon, tablo adları) İngilizce.

## Ürün kararları (kesinleşti)

- **9x9 klasik sudoku**, **3 zorluk**: Kolay / Orta / Zor (`easy` / `medium` / `hard`).
- Günlük bulmaca **yok**. Sabit bir kütüphane var: **her seviyede 50 bulmaca** (toplam 150), seviye içinde #1 en kolay → #50 en zor.
- Her bulmacanın kendi sıralaması var ("Emirhan 7:42 · Arkadaşı 8:15").
- Kütüphane ekranı: numaralı kartlar, durum (çözülmedi / ben çözdüm / o çözdü / ikimiz de — kim kazandı).
- **Hata göstergesi yok.** Yanlış rakam asla kırmızı yanmaz. Izgara dolunca "Bitir" aktif olur.
- **Bitirince kontrol:** çözüm yanlışsa "Çözüm hatalı" mesajı, hangi hücre olduğu söylenmez, süre akmaya devam eder.
  Başarısız kontrol için **ek ceza yok**.
- **İpucu (hint) = +30 sn.** Seçili hücrenin doğru değerini açar; seçili hücre yoksa rastgele boş hücreyi.
  - İpucu düğmesi önce SORAR (`hint-dialog.tsx`, Emirhan istedi, esprili ton): "Kutuyu doldur (+30 sn)" ya da
    "**{Rakip}'a sor** — bedava": ızgaranın PNG'si (`board-image.ts`, canvas'a çizilir, sorulan kutu turuncu çerçeveli,
    mesaj resmin içinde) Web Share ile paylaşılır → WhatsApp → kişi. Görsel diyalog açılınca hazırlanır (iOS paylaşımı
    tıklama anında dosya ister). Paylaşım yoksa (bilgisayar) indirme + api.whatsapp.com (wa.me emojiyi bozuyor).
  - **Panel açılınca süre durur** (sunucuda pause; ızgara da gizlenir — panel açıkken bedava düşünülmesin).
    Doldur → resume + hint (+30 sn) · Vazgeç/Esc/arka plan → resume · Sor → duraklatılmış kalır, cevap gelince "Devam et".
  - "Sor" hiçbir yere kaydedilmez, ceza yok.
- **Not alma** (aday rakamlar / pencil marks) serbest.
- **Duraklatma var.** Duraklatınca ızgara gizlenir, geçen süre sayılmaz (sunucuda `paused_at`/`resumed_at` olayları).
- **Sıralamaya ilk deneme sayılır.** Tekrar çözmek serbest, sıralamayı değiştirmez (kişisel en iyi ayrıca tutulabilir).
- **Süre sunucuda tutulur.** Bulmaca açılınca deneme başlar; sayfa yenilemek süreyi sıfırlamaz. Çözüm istemciye gönderilmez, doğrulama sunucuda.
- **Rakibin süresi varsayılan gizli**, yanındaki göz ikonuyla açılır. Ghost modu da aynı ikonla açılır (süreyi dolaylı açık ettiği için).
  - Ben o bulmacayı çözünce rakip süresi **kendiliğinden** görünür. Göz açmak kalıcıdır.
  - Kimin çözdüğü / çözmekte olduğu her zaman açık; gizli olan yalnızca süre ve hint sayısı. Kural sunucuda uygulanır.
  - Göz yalnızca rakip çözmüşse basılabilir.
  - "👁 Rakibin süresini görerek çözdü" notu **gösterilmeyecek** (karar verildi). Veri yine tutuluyor (`opponent_revealed`).
- **Otomatik duraklatma:** sekme gizlenince, sayfa kapanınca ya da oyun ekranından çıkınca oyun duraklar.
- **Hoş geldin ekranı** (Belinay'a sürpriz için, herkese bir kez): ilk girişte kütüphane `/welcome`'a yönlendirir
  (`users.welcomed_at`, 007 — DB'de, çünkü iOS'ta Safari ile ana ekran uygulamasının depolaması ayrı). 4 kaydırmalı
  sayfa: konfeti + rakibin kişisel notu (`users.welcome_note`, CLI ile yazılır — özel metin repoya girmez) · kurallar ·
  düello ("X şimdiden N bulmaca çözdü") · Ana Ekrana Ekle adımları + "Kolay #1 ile başla". Bildirimler önemsiz
  (Emirhan: "gitmese de olur") — hoş geldin ekranında bildirim izni istenmiyor.

- **Günkurusu teması** (Emirhan istedi: pembe tonlar + ızgaranın etrafında lilyum): `users.theme` 'classic'|'rose'
  (008; **009 ile sitenin VARSAYILANI 'rose'** — Emirhan: "default lilyumlu olsun"; DB default + tüm kullanıcılar + oturumsuz `DEFAULT_THEME`). Herkes kütüphane başlığındaki 🎨/🌸 düğmesiyle
  değiştirir (`components/theme-toggle.tsx` → `setThemeAction`). Kök layout `<html data-theme>` (oturum yoksa
  `sd_theme` çerezi — giriş ekranı da son temayla açılsın). Renkler globals.css `:root[data-theme='rose']`: sen = koyu
  gül, rakip = AÇIK adaçayı (gül↔yeşil renk körlüğünde karışır → parlaklıklar ayrık, ölçümler dosyada). Lilyumlar
  `components/lilies.tsx` — elle çizilmiş SVG, renkler `--lily-*`; `LilyDecor` (sayfa kenarları, z-index -1 →
  kapsayıcı kendi katman bağlamını kurmalı) + `GridLilies` (ızgaranın 2 köşesi). Klasikte CSS ile display:none.
  Takılma haritası ve WhatsApp görseli de temaya uyar. Uygulama ikonu/açılış ekranı mavi kalır (ana ekran tek ikon).
  Fabrika ayarı ve user:fresh temaya DOKUNMAZ.

### Ekstralar (yapılacak)
- **Ghost modu:** önce çözenin ilerleme çubuğu, ikinci çözene yan tarafta.
- **Replay:** ikisi de çözdükten sonra birbirinin çözümünü hızlandırılmış izleme.
- **Takılma haritası:** sonuç ekranında hücre başına harcanan süre heatmap'i (yan yana iki kişi).
- **Kafa kafaya skor tablosu:** toplam galibiyet (ör. 23–19), seviye bazında kırılım, ortalama/en hızlı süreler.
- **Bildirim:** "Arkadaşın Zor #12'yi 9:31'de çözdü, senin sıran 👀" (Web Push; başta uygulama içi "yenilikler" listesi de olur).

Ghost, replay ve heatmap'in hepsi `attempt_moves` hamle kaydından beslenir — bu yüzden hamle kaydı zorunlu.

## Teknik yığın (planlanan)

- **Next.js** (App Router) + PWA, API route'ları backend olarak (ayrı servis şimdilik yok).
- **PostgreSQL** (Neon/Supabase ücretsiz katman veya VPS). Emirhan DBA — SQL tarafında iddialı olabiliriz
  (window function'lar, kısıtlar, indeksler).
- **Auth:** basit (kullanıcı adı + şifre veya magic link).
- `src/core` saf TypeScript, framework bağımsız; hem frontend hem backend aynı modülü kullanacak.

## Mevcut kod (bulmaca motoru — tamamlandı)

```
src/core/
  grid.ts          Izgara tipi (81'lik düz dizi, 0 = boş), PEERS, parse/serialize, isValidSolution
  rng.ts           Tohumlu RNG (mulberry32) + shuffle — aynı seed = aynı bulmaca
  solver.ts        Hızlı backtracking (bit maske + MRV): countSolutions, hasUniqueSolution, solve, fillRandom
  generator.ts     Dolu ızgara üret → simetrik çiftler hâlinde sil → tek çözüm korunuyorsa kalsın
  human-solver.ts  Teknik bazlı insan çözücü (11 teknik), en zor teknik + emek skoru döner
  difficulty.ts    Seviye = gereken en zor tekniğin katmanı; DIFFICULTY_CONFIG; generateRated (yumuşatma dahil)
scripts/
  demo.ts            Örnek üretim + hız istatistiği
  build-puzzles.ts   150 bulmacalık havuzu üretir → data/puzzles.json + data/seed.sql
test/
  core.test.ts          Çözücü/jeneratör testleri
  human-solver.test.ts  Tekniklerin doğruluğu (600 bulmacada hiçbir doğru aday elenmiyor) + havuz tutarlılığı
data/
  puzzles.json, seed.sql  ÜRETİLMİŞ dosyalar — elle düzenleme, `npm run build:puzzles` ile yeniden üret
                          (seed.sql yalnızca INSERT içerir; tablo migration'da)
```

### Uygulama iskeleti (adım 2)
```
db/migrations/001_init.sql  users, sessions, puzzles, attempts, attempt_moves, attempt_events, puzzle_leaderboard view
db/setup-local.sql          yerel rol + veritabanı (sudoku / sudoku_duel)
src/server/db.ts            pg Pool (globalThis'te), query/queryOne/transaction
src/server/password.ts      scrypt özet (node:crypto), parametreler özetin içinde
src/server/auth.ts          oturum: ham token httpOnly çerezde (sd_session), SHA-256'sı DB'de; requireUser()
src/app/                    Next.js App Router: login (server action), geçici ana sayfa, manifest
scripts/db-*.ts             setup / migrate (checksum + advisory lock) / seed; scripts/lib/env.ts .env.local okur
scripts/create-user.ts      kayıt ekranı yok; kullanıcılar CLI ile eklenir
```
### Çözüm ekranı (adım 3)
```
src/core/board.ts           Tahta = givens + hamle listesinin replay'i (istemci/sunucu ortak). Rakam yazmak/silmek
                            hücrenin notlarını temizler; not yalnızca boş hücrede. movesToRestore (undo), peerNoteClears
src/core/rules.ts           HINT_PENALTY_MS, formatDuration
db/migrations/002_*.sql     attempt_active_ms(started_at, paused_at, paused_ms, at_ts) — aktif sürenin tek tanımı
src/server/attempts.ts      openAttempt / recordMoves / pause / resume / hint / finish — hepsi FOR UPDATE ile kilitli
src/server/api.ts           route yardımcısı: oturum (401), yalnızca JSON (415), ApiError → JSON
src/app/api/puzzles/[id]/open           POST {again?}  aç/sürdür; çözülmüşse sonucu döner; again=true → sıralama dışı yeni deneme
src/app/api/attempts/[id]/[action]      POST moves {moves:[{seq,cell,value,isNote}]} | pause | resume | hint {seq,cell} | finish
src/app/play/[difficulty]/[number]/     page (yalnızca givens gönderir) + game.tsx (UI) + sync.ts (sıralı kuyruk)
```
- **seq istemciden gelir** (1'den ardışık). Aynı seq + aynı hamle → atlanır (tekrar gönderim güvenli);
  aynı seq + farklı hamle → 409 `seq_conflict` (başka sekme); boşluk → 409 `seq_gap`. İstemci 4xx'te durumu yeniden yükler.
- Hint de hamle kaydına girer (`by_hint`); seq'i kuyrukta sıra gelince ayrılır. Hint sonrası undo geçmişi silinir.
- Rakam yazınca komşulardaki aynı aday notları otomatik kapanır — bunlar da ayrı not hamlesi olarak kaydedilir (replay tutarlı).
- Duraklatma istemcide anında (ızgara gizlenir), devam ise sunucu yanıtıyla açılır.
- Otomatik duraklatma `moves` isteğine `pause: true` ile gider: bekleyen hamleler + duraklatma tek transaction'da,
  `keepalive` fetch ile (ayrı istekler olsa duraklatma hamlelerden önce varıp onları reddettirebilirdi).

### Kütüphane + sıralama (adım 4)
```
db/migrations/003_*.sql     puzzle_reveals(user_id, puzzle_id, revealed_at) — göz ikonu, kalıcı
src/server/standings.ts     getStandings (tek sorgu, görünürlük süzülmüş), revealOpponent, headToHead
src/app/api/puzzles/[id]/standings      GET  bulmacanın sıralaması
src/app/api/puzzles/[id]/reveal         POST göz ikonu
src/app/page.tsx + library-grid.tsx     kütüphane: ?d= sekmeleri, 50 kart, kafa kafaya skor satırı
src/app/components/standings.tsx        RevealButton, RivalLine (oyun ekranı), StandingsList (sonuç kartı)
```
- "Rakipler" şimdilik diğer tüm kullanıcılar (CROSS JOIN users); grup/lig gelirse kapsam standings.ts'de daraltılır.

### Ghost modu (adım 5a)
```
db/migrations/004_*.sql     VIEW attempt_move_times: her hamlenin active_ms'i (pause→resume aralıkları LEAD ile,
                            hamleden önceki kısımları düşülür) + hints_so_far. Replay ve heatmap de bunu okuyacak.
src/core/progress.ts        progressTimeline (zamana göre dolu hücre), progressAt, timeToReach
src/server/ghost.ts         getGhosts — görünürlük standings ile aynı kural; yalnızca [süre, dolu hücre] noktaları gider
src/app/api/puzzles/[id]/ghosts         GET
src/app/components/ghost.tsx            GhostBars (Sen vs rakip çubuğu + "x gerideysin/öndesin"), GhostShowButton
```
- Ölçü **dolu hücre** (doğruluk değil) — kendi çubuğum hata göstergesine dönüşmesin diye; ghost da aynı ölçüyü kullanır.
- Zaman ekseni ekrandaki süre (aktif + o ana kadarki hint cezası); ben duraklayınca ghost da durur.
- Fark = benim şu anki sürem − rakibin şu anki doluluğuma ulaştığı an.
- Göz ikonu süreyi ve ghost'u birlikte açar. Ghost'u gizle/göster tercihi localStorage'da (`sd-ghost-hidden`).
- Tekrar denemelerde de çalışır (çözmüş olduğum için rakip görünür) — rakiple yeniden yarışmak için.

### Replay (adım 5b)
```
src/core/replay.ts          movesUntil (ikili arama), frameAt → {board, hinted, lastCell} — her kare baştan kurulur
src/server/replay.ts        getReplay — o bulmacayı çözmüş herkesin ilk denemesi, hamleler [atMs, cell, value, isNote, byHint]
src/app/play/[difficulty]/[number]/replay/   page (sunucuda veri, API yok) + replay-viewer.tsx
```
- **Erişim:** yalnızca bakan kişi o bulmacayı ilk denemede çözdüyse — replay rakamları (çözümü) gösterir, göz ikonu yetmez.
  Tek çözen kendi replay'ini izleyebilir.
- Herkes aynı zaman çizelgesinde yan yana. **Eksen = gerçek çözüm süresi** (`duration_ms`, aktif süre; hint cezası
  HARİÇ — Emirhan: "3 dk'da 30 ipucuyla çözsem replay 18 dk olmamalı"). Cezalı süre yalnızca bilgi satırında.
  Ghost ise bilerek cezalı ekseni kullanır (sıralamaya göre yarış).
- Hız 1–60×, kaydırıcı, boşluk/oklar. Son hamle mavi, hint'le açılan mor, **yanlış rakam düzeltilene kadar kırmızı**
  (çözüm replay'e gönderilir — yalnızca çözmüş kişiye; çözüm ekranındaki "hata göstergesi yok" kuralı burada geçerli değil).
- Giriş noktası: sonuç kartındaki "▶ Replay".

### Takılma haritası (adım 5c)
```
db/migrations/005_*.sql     VIEW attempt_cell_times(attempt_id, cell, ms, moves) — iki hamle arası süre (LAG)
                            SONRAKİ hamlenin hücresine; toplam = son hamlenin aktif zamanı
src/server/heatmap.ts       getHeatmaps — erişim replay ile aynı (ilk denemeyi çözmüş olmak)
src/app/api/puzzles/[id]/heatmap        GET
src/app/components/heatmap.tsx          sonuç ekranında, kartın altında; oyuncular yan yana
```
- Not almak da sayılır; hint'te, hint'e basmadan önceki süre o hücreye gider. Son hamle → Bitir arası sayılmaz.
- Renk: tek ton mavi, 5 kademe, **ortak ölçek** (iki harita karşılaştırılabilir), karekök (tek uzun hücre gerisini
  soldurmasın). Açık/karanlık kademeleri ayrı, dataviz validator `--ordinal` ile doğrulandı (heatmap.module.css başında).
- Metin karşılığı: hücreye dokununca "(4,7) · Sen 0:42 · Belinay 1:10"; her haritanın altında en uzun 3 hücre.
- Tekrar denemeden sonra da ilk denemelerin haritası gösterilir (sıralamadaki denemeler).

### Kafa kafaya tablo (adım 5d)
```
src/core/duel.ts            duelResult (rank karşılaştırması — kütüphane rozetiyle aynı kural), currentStreak
src/server/stats.ts         getHeadToHead: düello çiftleri (puzzle_leaderboard self-join), seviye + toplam tek sorguda
                            GROUPING SETS; çözülen sayıları da GROUPING SETS
src/app/stats/page.tsx      /stats — büyük skor + galibiyet payı çubuğu, seri, seviye tablosu, son 10 düello
```
- Düello = ikimizin de ilk denemede çözdüğü bulmaca. **Ortalama / en hızlı yalnızca düellolardan** (adil + gizlilik:
  benim çözmediğim bulmacada rakip süresi kullanılmaz). Çözülen sayıları tüm ilk denemelerden (zaten herkese açık).
- Galibiyet payı çubuğu: ben / rakip iki renk (açık #2f5fd0/#c2671b, karanlık #6d93f0/#e76624 — validator geçti),
  uçlarda isimle doğrudan etiketli. Tabloda iyi olan süre kalın.
- Kütüphanedeki skor satırı /stats'a bağlantı.

### Bildirimler (adım 5e)
```
db/migrations/006_*.sql     notifications (+ trigger attempts_notify_solved: ilk denemede çözülünce diğer herkese satır),
                            push_subscriptions (endpoint UNIQUE, https zorunlu)
src/core/notify.ts          rivalSolvedText + accusativeSuffix (Zor #12'yi, Orta #9'u, Kolay #40'ı — ünlü uyumu)
src/server/notifications.ts getNotifications (metin OKUNURKEN üretilir), unreadCount, markRead(upTo)
src/server/push.ts          web-push (VAPID); 404/410 → abonelik silinir; anahtar yoksa push sessizce kapalı
src/app/api/push/[action]   GET key · POST subscribe | unsubscribe | test
src/app/api/notifications/read          POST {upTo}
src/app/news/               /news "Yenilikler": PushToggle (izin + abonelik), liste, MarkRead (istemciden POST)
public/sw.js                service worker: push → showNotification (tag = bulmaca), tıklayınca ilgili sayfa
scripts/push-keys.ts        npm run push:keys → .env.local'e VAPID_PUBLIC_KEY / _PRIVATE_KEY / _SUBJECT (varsa dokunmaz)
```
- Metin, görünürlük kuralına okunduğu anda uyar: çözmediysem ve göz açmadıysam **süre yok** ("…çözdü, senin sıran 👀");
  çözdüysem düello sonucu ("…9:31 sürede çözdü — düelloyu sen kazandın 🏆 (7:42)"). Spec'teki örnek ("9:31'de çözdü,
  senin sıran") gizlilik kuralıyla çelişiyordu, bu yüzden böyle.
- Push, Bitir yanıtından SONRA `after()` ile gider (yanıtı geciktirmez). Aynı bulmaca için yeni bildirim eskisinin yerine geçer.
- Telefonda push için HTTPS'te yayın şart (localhost istisna); iPhone'da ayrıca Ana Ekrana Ekle (PWA). VAPID_SUBJECT
  şimdilik yer tutucu (`mailto:sudoku-duel@example.invalid`) — yayına alırken gerçek bir iletişim adresiyle değiştir.
- Okundu işareti sayfa GET'inde değil istemciden POST'ta (prefetch yanlışlıkla okundu saymasın); upTo'dan sonra gelen yeni
  bildirim okunmamış kalır.
- Kart durumları: none / open / mine (yalnız ben) / theirs (yalnız o) / won / lost / draw (rank'e göre).

- Paket `"type": "module"`; Next 16, React 19, `pg` (ORM yok, düz SQL). Import alias `@/*` → `src/*`.
- Migration'lar değiştirilmez; değişiklik = yeni `NNN_ad.sql` (çalıştırıcı checksum farkında hata verir).
- `.env.local` → `DATABASE_URL` (şablon: `.env.example`).

### Komutlar
```
npm test                 # tüm testler (node:test + tsx)
npm run typecheck        # tsc
npm run demo             # örnek bulmaca + hız
npm run build:puzzles    # havuzu yeniden üret (deterministik)
npm run dev / build      # Next.js
npm run db:setup         # yerel rol+DB (postgres şifresini sorar), bir kez
npm run db:migrate       # migration'ları uygula
npm run db:seed          # 150 bulmacayı yükle (tekrar çalıştırmak güvenli)
npm run db:factory-reset [-- dene]   # FABRİKA AYARI: tüm denemeler/bildirimler/göz/push/oturumlar TRUNCATE (RESTART
                                     # IDENTITY, CASCADE yok — yeni tablo bağlanırsa hata verir, listeye bilinçli ekle),
                                     # herkesin hoş geldin'i sıfır. Kullanıcı/şifre/not/bulmaca kalır. "sifirla" onayı;
                                     # "dene" uygular + gösterir + GERİ ALIR. Belinay'la paylaşmadan önce canlıda çalıştırılacak.
npm run user:create -- emirhan "Emirhan"   # kullanıcı ekle/şifre güncelle (şifre stdin ya da SUDOKU_PASSWORD)
npm run push:keys        # Web Push VAPID anahtarlarını .env.local'e ekle (bir kez; değiştirmek abonelikleri bozar)
npm run user:note -- belinay file not.txt     # hoş geldin notu (UTF-8 dosya). Eylemler: show (varsayılan) | file | type | clear | reset
                                              # DÜZ KELİME: Windows PowerShell'de npm "--" ve "--xxx" bayraklarını yutar,
                                              # betiğe ulaşmaz (Emirhan'da "--show" notu klavyeden istedi). Betik argümanına
                                              # asla "--" ile başlayan seçenek tasarlama.
npm run user:fresh -- belinay                 # hesabı "hiç girmemiş" yap: denemeler/göz/push/oturum silinir, bildirimler
                                              # okunmamış, hoş geldin tekrar; şifre+not kalır. Sayıları gösterip ad ile onay ister.
                                              # Emirhan canlıda Belinay hesabıyla test ediyor → sürprizden ÖNCE çalıştırılmalı
```

### Terminoloji — karıştırma
- **givens** = bulmacada başta verilen rakamlar (kodda bu anlamda).
- **hint** = oyundaki +30 sn'lik ipucu özelliği.
Türkçe metinde ikisine de "ipucu" denebildiği için kodda bu ayrım korunmalı.

### Zorluk sistemi
- Teknik katmanları (`TECHNIQUE_TIER`): 0 = singles; 1 = pointing, claiming, naked/hidden pair;
  2 = naked/hidden triple, X-Wing, XY-Wing, Swordfish; 3 = bizim tekniklerle çözülemiyor (havuza alınmaz).
- `DIFFICULTY_CONFIG`: easy `{tier 0, minGivens 36}`, medium `{tier 1, minGivens 28}`, hard `{tier 2}`.
- Yumuşatma: hedeften zor çıkan bulmacaya çözümden simetrik çiftler hâlinde rakam eklenir (tek çözüm bozulmaz).
- Her seed tek seviyeye atanır (seviyeler arası çözüm ızgarası paylaşılmaz). Havuzda tekrar eden bulmaca/çözüm yok.
- Mevcut havuz: Kolay 36–37 rakam (sadece hidden single); Orta 28–32 (çoğu pointing/claiming);
  Zor 26–33 (48/50 XY-Wing, 1 X-Wing, 1 Swordfish). ~1060 seed, ~5 sn.

**Karar — zorluk böyle kalıyor** (Emirhan: "şu anki zor seviyesi iyi"). Zor'dan bir tık zor 10 bulmacalık bir
"Emirhan seviyesi" konuşuldu, sonra vazgeçildi. Yeniden açılırsa: mevcut 150'lik havuz DEĞİŞMEMELİ (canlıda denemeler
var) → yeni seviye build-puzzles döngüsüne eklenmez, havuzun son seed'inden (1059) SONRASI ayrı taranır; aday
= minimal bulmaca, tier 2, birden çok ileri teknik adımı. Not: minimal bulmacaları toplu derecelendirmek yavaş
(2000 seed > 5 dk sürdü, bitmedi).

## Veri modeli (db/migrations/001_init.sql)

```
users(id, username UNIQUE, display_name, password_hash, created_at)
sessions(token_hash BYTEA PK, user_id, created_at, expires_at)
puzzles(id, difficulty, number, seed, givens CHAR(81), solution CHAR(81), given_count, score,
        hardest_technique, techniques JSONB)  UNIQUE(difficulty, number), UNIQUE(givens)
attempts(id, user_id, puzzle_id, status 'in_progress'|'solved', is_first_attempt, started_at,
         paused_at, paused_ms, finished_at, duration_ms, hints_used, failed_checks,
         final_time_ms GENERATED, opponent_revealed)
attempt_moves(attempt_id, seq, cell, value /*0=sil*/, is_note, by_hint, server_ts)  PK(attempt_id, seq)
attempt_events(id, attempt_id, type /* pause|resume|hint|check_failed|reveal_opponent */, server_ts)
puzzle_leaderboard  -- VIEW: ilk deneme + solved, RANK() OVER (PARTITION BY puzzle_id ORDER BY final_time_ms, finished_at)
```
- `final_time_ms` = `duration_ms` (aktif süre, duraklamalar hariç) + hint × 30 sn — generated column.
- `paused_at` (şu anki duraklamanın başı) + `paused_ms` (bitmiş duraklamaların toplamı) anlık durum içindir;
  olay geçmişi `attempt_events`'te. Aktif süre = (bitiş|şimdi) − started_at − paused_ms − sürmekte olan duraklama.
- Kısmi unique indeksler: kullanıcı×bulmaca başına tek ilk deneme, tek açık deneme.
- Status `CHECK` ile kısıtlı TEXT (enum değil, kolay genişlesin diye); bitiş alanları status ile tutarlı olmak zorunda.
- Izgaranın anlık hâli ayrıca tutulmuyor, `attempt_moves`'tan türetiliyor (adım 3'te gerekirse snapshot sütunu eklenir).

## Yol haritası

1. ✅ Bulmaca motoru: jeneratör, tek çözüm kontrolü, insan çözücü, zorluk, 150'lik havuz
2. ✅ Next.js iskeleti + DB şeması/migration + basit auth (yerel DB'de kısıtlar ve giriş akışı uçtan uca doğrulandı)
3. ✅ Çözüm ekranı: ızgara, not alma, klavye/dokunmatik giriş, sunucu tarafı zamanlama, duraklatma, hint, Bitir/kontrol
4. ✅ Kütüphane ekranı + bulmaca başına sıralama + göz ikonu + otomatik duraklatma
5. Ekstralar:
   - ✅ Ghost
   - ✅ Replay
   - ✅ Takılma haritası
   - ✅ Kafa kafaya tablo
   - 🔶 Bildirimler — trigger, metin/görünürlük, okundu, abonelik uçları doğrulandı (18 kontrol);
     gerçek push tarayıcıda denenmedi (Chrome'da /news → Aç → Test)
6. ✅ Yayına alma — **canlı: https://whoisbettersudokuplayer.vercel.app** (eski `sudoku-duel-five.vercel.app` → yönlendirme, Vercel Domains) (Vercel fra1 + Neon Frankfurt, sıfırdan veri).
   GitHub: `EmirhanPiskin/sudoku-duel` (private). İlk yükleme Vercel CLI ile (Git import "repository couldn't be found"
   verdi); sonra Emirhan Git bağlantısını kurdu → **`main`'e her push otomatik yayına çıkar**. Rehber: `docs/deploy.md`.
   Şema değişikliği varsa: ÖNCE canlıya `db:migrate` (DATABASE_URL_UNPOOLED ile), SONRA push.
   Doğrulandı: sayfalar/ikonlar/manifest/sw, fra1, Neon bağlantısı (~250 ms giriş denemesi).
   Bekleyen: iPhone'da Ana Ekrana Ekle + push testi. Belinay'a SÜRPRİZ — canlıda onun hesabına/bildirimlerine
   dokunacak test yapma; canlıda test kullanıcısı açarsan (rakip listesine ve onun bildirimlerine düşer) hemen sil.
   - Native mobil uygulama konuşuldu → şimdilik HAYIR: sunucu yine gerekli, iPhone dağıtımı (Apple hesabı/Mac) zor,
     arayüz baştan yazılırdı. PWA + Ana Ekrana Ekle ile aynı sonuç. Geniş kitleye açılırsa yeniden düşünülür
     (src/core ve API aynen kullanılır). Belinay iPhone kullanıyor → iOS 16.4+, Safari'den Ana Ekrana Ekle şart.

7. ✅ Tasarım iyileştirmeleri (Emirhan seçti, bu sırayla): ✅ iPhone uyumu + alt menü → ✅ görsel kimlik → ✅
   oyun ekranı hissi (animasyon, kutlama, tuş boyutu) → ✅ kütüphane + giriş ekranı.
8. ✅ Son dokunuşlar: yükleme iskeletleri, ipucu paneli (rakibe sor), hoş geldin ekranı + kişisel not, çevrimdışı
   sayfası, iOS açılış ekranları, günkurusu teması + lilyumlar, fabrika ayarı / user:fresh betikleri,
   metin haritası `docs/metinler.md` (Emirhan metinleri kendisi düzenleyecek).

**Durum (2026-12-07): proje tamam.** Açık kalanlar (hepsi isteğe bağlı, Emirhan önemsiz saydı):
- Oturum girişten itibaren sabit 30 gün (kayan değil) → Belinay ayda bir yeniden giriş yapar.
- Şifre değiştirme ekranı yok (CLI ile). Bildirimler: VAPID_SUBJECT yer tutucu, iPhone'da gerçek push denenmedi.
- Emirhan'ın bulunduğu bazı ağlar 5432'yi engelliyor → canlı DB betikleri için başka ağ ya da Neon SQL Editor
  (migration elle uygulanırsa schema_migrations'a dosya adı + checksum satırı da eklenmeli).
- Sürpriz öncesi: canlıda `db:factory-reset`, Belinay hesabıyla bir daha girmemek, giriş bilgilerini vermek.

### Tasarım notları
- `src/app/(tabs)/` route group: `/`, `/stats`, `/news` + `layout.tsx` (alt menü `components/tab-bar.tsx`). Oyun ve
  replay grubun DIŞINDA (menü yok, kendi ← bağlantıları var). Okunmamış sayısı `sd:unread` olayıyla anında güncellenir.
- `viewport-fit=cover`; `main` ve oyun/replay sayfaları `env(safe-area-inset-*)` ile boşluk bırakır.
- CSS modüllerinde sınıf adı çakışmasına dikkat (zil rozeti ve kart rozeti aynı `.badge` idi → kartlar bozuldu).
- **Görsel kimlik** (globals.css başı): yazı tipi Nunito (next/font, tnum var — saat kaymaz; `--font-sans` `<html>`
  sınıfında tanımlı, `:root`'ta TANIMLAMA yoksa ezer). Renk dili: sen = mavi `--me`/`--accent`, rakip = turuncu `--rival`,
  hint = mor `--hint` — modüllerde yeniden tanımlama, genel değişkeni kullan. Köşe `--radius-sm/--radius/--radius-lg`,
  gölge `--shadow-sm/--shadow/--shadow-lg`, ikincil zemin `--surface-2`. Marka: `components/brand.tsx` (ikonun CSS kopyası).
- Genel `button:hover`/`:active` kuralları `:where()` içinde (özgüllük 0) — modüldeki şeffaf düğmeler maviye boyanmasın.
- Turuncu/mavi METİN gerekiyorsa `--rival-text` / `--me-text` (tintli zeminde ≥4.5:1 ölçüldü; `#c2671b` metin 3.4:1
  kalıyordu). `--rival`/`--me` yalnızca işaret (çizgi, çubuk, nokta, kenarlık) için.
- **Kütüphane:** `outcome.ts` (sunucu + istemci ortak; 'use client' dosyasından sunucuya fonksiyon import edilemez).
  "Sıradakiler" = yarım kalanlar + rakibin çözüp benim açmadıklarım, yatay kaydırmalı şerit (ızgarayı aşağı itmesin).
  Kartlar: kenarlık nötr, durum hapta (Kazandın/Kaybettin/Sıran!/Devam/Bekliyor/Berabere), düelloyu kazananın
  süresinin altında kendi renginde çizgi; kimsenin dokunmadığı kartta yalnızca soluk numara. Sekmelerde ilerleme çubuğu.
- Giriş: `login/login.module.css` — ortada eğik büyük logo, arka planda hafif mavi/turuncu ışık.
- **Oyun hissi** (game.tsx/game.module.css "Hissiyat"): rakam yazınca `pop` (her rakamda aynı), hint'te mor parlama,
  "Çözüm hatalı"da ızgara sallanır + kırmızı hap mesaj, ızgara dolunca Bitir nabız atar (doluluk, doğruluk DEĞİL),
  çözünce çapraz dalga + `components/confetti.tsx`. Sonuç kartı başlığı (yalnızca ilk deneme): Kazandın / X daha
  hızlıydı / Berabere / "Sıra X'te". Fark ekrandaki aşağı yuvarlanmış saniyelerden. Türkçe isim eki: `nameSuffix`
  (core/notify.ts). Tuşlar ~60px yüksek; kalan adet GÖSTERİLMEZ (Emirhan istemedi), biten rakam yalnızca soluk.
  Kural: hiçbir animasyon tek bir hücrenin doğru/yanlış olduğunu belli etmez. `prefers-reduced-motion` saygı görür.
- Ekran görüntüsüyle kontrol: Playwright WebKit, iPhone 14 profili (geçici, scratchpad'de — projeye bağımlılık eklenmedi).

- **Çevrimdışı:** `public/sw.js` yalnızca sayfa açılışlarını (navigate) yakalar — önce ağ, olmazsa önbellekteki
  `public/offline.html` (tek başına HTML, dış dosya yok; internet gelince kendini yeniler). Önbellekte BAŞKA hiçbir şey
  yok (süre/veri hep sunucudan). offline.html değişirse sw.js'te `CACHE` sürümünü artır. SW artık her sayfada kaydedilir
  (`components/sw-register.tsx`, yalnızca production).
- **Açılış ekranı (iOS):** `app/splash/[device]` — build'de statik PNG (ikonun mavisi + 3×3 motif), `splash/devices.ts`
  iPhone boyut listesi; layout `appleWebApp.startupImage`. iOS yalnızca birebir eşleşen boyutu kullanır, yeni model → listeye ekle.

### Yayın notları
- `src/app/icon.tsx` (/icon/32, /192, /512) ve `apple-icon.tsx` (180) `ImageResponse` ile build'de üretilir; çizim `icon-art.tsx`.
- `vercel.json` → `regions: ["fra1"]`. `package.json` → `engines.node >= 22`.
- Canlıda `DATABASE_URL` = Neon **pooled**; betikler `DATABASE_URL_UNPOOLED` varsa onu kullanır (advisory lock doğrudan
  bağlantı ister) ve bağlandığı host'u ilk satırda yazar. Vercel build migration çalıştırmaz — önce şema, sonra kod.
- `.gitattributes` her şeyi LF yapar; migration checksum'ı da CRLF→LF normalize eder (Windows'ta "değiştirilmiş" hatası olmasın).
- Git: `main` dalı. Commit sonuna `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.

Yerel geliştirme: Windows'ta PostgreSQL 18 servisi (localhost:5432) kurulu.
