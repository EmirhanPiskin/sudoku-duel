# Sitedeki metinler — nerede, ne yazıyor

Kullanıcıya görünen bütün yazılar, ekranlara göre. **Konum** sütununa tıklayınca VS Code dosyayı o satırda açar.

## Düzenlerken dikkat

- **Satır numaraları kayar.** Bir dosyada bir satır ekleyip silince alttakilerin numarası değişir. Numara tutmazsa
  metni dosyada arat (Ctrl+F).
- **`${...}` ve `{...}` içindekiler değişkendir**, yerine isim, süre ya da sayı gelir: `${rival}` → "Emirhan",
  `{t.duels}` → "7". Bunları silme; etrafındaki yazıyı değiştir.
- **İsim ekleri otomatik:** `{r}{nameSuffix(r, 'dat')} sor` → "Emirhan'a sor", "Belinay'a sor". `'dat'` = -a/-e,
  `'loc'` = -da/-de, `'abl'` = -dan/-den. Cümleyi değiştirirken gerekirse eki de değiştir.
- **Tırnak türü:** `'…'` içindeki bir metinde kesme işareti (') kullanacaksan dış tırnağı `"…"` yap ya da `’`
  (eğik kesme) kullan. Örnek: `"iPhone'da …"`.
- JSX'te (etiketlerin arasında) düz `'` yazınca derleme uyarı verebilir; `&apos;` ya da `’` kullan.
- **Testli metinler:** bildirim cümleleri ([notify.ts](<src/core/notify.ts>)) testlerde birebir kontrol ediliyor.
  Değiştirirsen `npm test` kırılır; [test/notify.test.ts](<test/notify.test.ts>)'teki beklenen cümleleri de güncelle.
- Değişiklikten sonra: `npm run typecheck` ve `npm test`, sonra `git push`. Metin değişikliği veritabanı istemez.

---

## Uygulamanın adı ve sloganı (birkaç yerde aynı)

| Ne | Metin | Konum |
|---|---|---|
| Sekme başlığı + açıklama | Sudoku Düello · Aynı sudokular, kim daha hızlı? | [layout.tsx:15](<src/app/layout.tsx#L15>) |
| Ana ekran ikonunun altındaki ad | Sudoku Düello | [layout.tsx:19](<src/app/layout.tsx#L19>) |
| Uygulama adı / kısa ad / açıklama (Android, yükleme) | Sudoku Düello · Düello · … | [manifest.ts:7](<src/app/manifest.ts#L7>) |
| Logo yazısı | Sudoku **Düello** | [brand.tsx:20](<src/app/components/brand.tsx#L20>) |

## Giriş ekranı

| Ne | Metin | Konum |
|---|---|---|
| Başlık | Sudoku Düello | [login/page.tsx:17](<src/app/login/page.tsx#L17>) |
| Slogan | Aynı sudokular, kim daha hızlı? | [login/page.tsx:19](<src/app/login/page.tsx#L19>) |
| Alan adları | Kullanıcı adı · Şifre | [login-form.tsx:12](<src/app/login/login-form.tsx#L12>), [:16](<src/app/login/login-form.tsx#L16>) |
| Düğme | Giriş yap / Giriş yapılıyor… | [login-form.tsx:21](<src/app/login/login-form.tsx#L21>) |
| Hata: boş alan | Kullanıcı adı ve şifre gerekli. | [actions.ts:15](<src/app/actions.ts#L15>) |
| Hata: yanlış giriş | Kullanıcı adı ya da şifre yanlış. | [actions.ts:16](<src/app/actions.ts#L16>) |

## Hoş geldin ekranı — hepsi [welcome-slides.tsx](<src/app/welcome/welcome-slides.tsx>)

| Ne | Metin | Konum |
|---|---|---|
| Sağ üst | Atla | [:56](<src/app/welcome/welcome-slides.tsx#L56>) |
| **1. sayfa** başlık | Hoş geldin, {isim}! 🎉 | [:69](<src/app/welcome/welcome-slides.tsx#L69>)–[71](<src/app/welcome/welcome-slides.tsx#L71>) |
| Davet cümlesi | {rakip} seni bir sudoku düellosuna çağırıyor. Aynı bulmacalar — kim daha hızlı? | [:76](<src/app/welcome/welcome-slides.tsx#L76>) (rakip yoksa [:79](<src/app/welcome/welcome-slides.tsx#L79>)) |
| Not kartı başlığı | 💌 {rakip}'dan bir not | [:85](<src/app/welcome/welcome-slides.tsx#L85>)–86 |
| Notun kendisi | *(veritabanında)* | `npm run user:note -- belinay file not.txt` |
| **2. sayfa** başlık | Kurallar basit | [:95](<src/app/welcome/welcome-slides.tsx#L95>) |
| Maddeler (başlık + açıklama) | 150 bulmaca, 3 seviye · Süre hile yapmaz · İlk deneme sayılır · Takılırsan · Hata göstergesi yok | [:97](<src/app/welcome/welcome-slides.tsx#L97>)–[110](<src/app/welcome/welcome-slides.tsx#L110>) |
| **3. sayfa** başlık | Kafa kafaya | [:117](<src/app/welcome/welcome-slides.tsx#L117>) |
| Maddeler | Süreler gizli · Hayalet modu · Replay · "Sıran!" | [:119](<src/app/welcome/welcome-slides.tsx#L119>)–[129](<src/app/welcome/welcome-slides.tsx#L129>) |
| Rakip kutusu | {rakip} şimdiden N bulmaca çözdü. Yetiş bakalım 😏 | [:138](<src/app/welcome/welcome-slides.tsx#L138>)–140 |
| Rakip hiç çözmediyse | {rakip} henüz hiç çözmedi. İlk sen başla! 🏁 | [:147](<src/app/welcome/welcome-slides.tsx#L147>) |
| **4. sayfa** başlık | Hazır mısın? | [:157](<src/app/welcome/welcome-slides.tsx#L157>) |
| iPhone: ana ekrana ekleme kutusu | Önce bir ipucu 📲 · Safari'de alttaki Paylaş… · Ana Ekrana Ekle'yi seç · Ana ekrandaki ikondan aç… · Oradan açınca bir kez daha giriş… | [:160](<src/app/welcome/welcome-slides.tsx#L160>)–[170](<src/app/welcome/welcome-slides.tsx#L170>) |
| Diğer telefonlar | İpucu 📲 · Tarayıcı menüsünden "Ana ekrana ekle"… | [:175](<src/app/welcome/welcome-slides.tsx#L175>)–176 |
| Düğmeler | Kolay #1 ile başla → · Kütüphaneye git | [:181](<src/app/welcome/welcome-slides.tsx#L181>), [:184](<src/app/welcome/welcome-slides.tsx#L184>) |
| Alttaki ileri düğmesi | Hadi bakalım → (1. sayfa) / İleri → | [:205](<src/app/welcome/welcome-slides.tsx#L205>) |
| Sekme başlığı | Hoş geldin · Sudoku Düello | [welcome/page.tsx:5](<src/app/welcome/page.tsx#L5>) |

## Kütüphane

| Ne | Metin | Konum |
|---|---|---|
| Çıkış düğmesi | Çıkış | [(tabs)/page.tsx:48](<src/app/(tabs)/page.tsx#L48>) |
| Selam | Merhaba, {isim} | [(tabs)/page.tsx:54](<src/app/(tabs)/page.tsx#L54>) |
| Skor satırı | Sen 3 – 5 Belinay · N berabere · tablo → | [(tabs)/page.tsx:57](<src/app/(tabs)/page.tsx#L57>)–60 |
| Bölüm başlığı | Sıradakiler | [(tabs)/page.tsx:67](<src/app/(tabs)/page.tsx#L67>) |
| Sıradakiler alt yazısı | Yarım kaldı / {rakip} çözdü, sıran! | [(tabs)/page.tsx:80](<src/app/(tabs)/page.tsx#L80>) |
| Fazlası | +N bulmaca daha seni bekliyor | [(tabs)/page.tsx:89](<src/app/(tabs)/page.tsx#L89>) |
| Seviye adları (her yerde) | Kolay · Orta · Zor | [difficulty.ts:17](<src/core/difficulty.ts#L17>) |
| Kart durum hapları | Kazandın · Kaybettin · Berabere · Devam · Sıran! · Bekliyor | [library-grid.tsx:13](<src/app/(tabs)/library-grid.tsx#L13>)–18 |
| Kart satırları | Sen · çözüyor · devam | [library-grid.tsx:23](<src/app/(tabs)/library-grid.tsx#L23>), [:50](<src/app/(tabs)/library-grid.tsx#L50>) |
| Göz düğmesi ipucu yazısı | Rakibin süresini göster | [library-grid.tsx:66](<src/app/(tabs)/library-grid.tsx#L66>) |
| Tema düğmesi ipucu yazısı | Tema: … — … için dokun | [theme-toggle.tsx:31](<src/app/components/theme-toggle.tsx#L31>)–32 |
| Tema adları | Klasik · Günkurusu | [theme.ts:6](<src/core/theme.ts#L6>) |

## Alt menü

| Ne | Metin | Konum |
|---|---|---|
| Sekmeler | Kütüphane · Kafa kafaya · Yenilikler | [tab-bar.tsx:12](<src/app/components/tab-bar.tsx#L12>)–14 |

## Oyun ekranı — [game.tsx](<src/app/play/[difficulty]/[number]/game.tsx>)

| Ne | Metin | Konum |
|---|---|---|
| Başlık eki (tekrar denemede) | · tekrar | [:546](<src/app/play/[difficulty]/[number]/game.tsx#L546>) |
| Saat altı | ipucu +0:30 | [:550](<src/app/play/[difficulty]/[number]/game.tsx#L550>) |
| Rakip satırı | Belinay: henüz başlamadı / çözüyor… / çözdü | [standings.tsx:64](<src/app/components/standings.tsx#L64>)–66 |
| Göz düğmesi (oyunda) | Rakibin süresini ve ghost'unu göster | [standings.tsx:79](<src/app/components/standings.tsx#L79>) |
| Duraklatma | Duraklatıldı · Süre durdu, ızgara gizli · Devam et / Devam ediliyor… | [:588](<src/app/play/[difficulty]/[number]/game.tsx#L588>)–590 |
| Araç düğmeleri | Geri al · Sil · Not açık/kapalı · İpucu | [:675](<src/app/play/[difficulty]/[number]/game.tsx#L675>)–689 |
| Bitir düğmesi | Bitir / Kontrol ediliyor… | [:711](<src/app/play/[difficulty]/[number]/game.tsx#L711>) |
| Yanlış çözüm | Çözüm hatalı | [:53](<src/app/play/[difficulty]/[number]/game.tsx#L53>) |
| Bağlantı koptu | Bağlantı yok — hamleler bekliyor, süre sunucuda akıyor | [:713](<src/app/play/[difficulty]/[number]/game.tsx#L713>) |
| Klavye satırı (yalnız bilgisayar) | Klavye: 1–9 · Shift+rakam not · … | [:714](<src/app/play/[difficulty]/[number]/game.tsx#L714>) |
| Başka sekmede açık | Bu bulmaca başka bir sekmede de açık — … / Senkron sorunu — … | [:219](<src/app/play/[difficulty]/[number]/game.tsx#L219>)–220 |
| Açılamadı | Sunucuya ulaşılamadı · ← Kütüphane · Tekrar dene | [:209](<src/app/play/[difficulty]/[number]/game.tsx#L209>), [:530](<src/app/play/[difficulty]/[number]/game.tsx#L530>)–532 |
| Sekme başlığı | Kolay #12 · Sudoku Düello | [play/…/page.tsx:30](<src/app/play/[difficulty]/[number]/page.tsx#L30>) |

### Çözünce (sonuç kartı)

| Ne | Metin | Konum |
|---|---|---|
| Rakip henüz çözmediyse | Çözdün! 🎉 · Sıra {rakip}'da — süren onu bekliyor | [:66](<src/app/play/[difficulty]/[number]/game.tsx#L66>) |
| Kazandıysan | 🏆 Kazandın! · {rakip}'dan 0:42 daha hızlı | [:77](<src/app/play/[difficulty]/[number]/game.tsx#L77>) |
| Kaybettiysen | {rakip} daha hızlıydı · Aradaki fark 0:42 | [:79](<src/app/play/[difficulty]/[number]/game.tsx#L79>) |
| Berabere | Berabere! · Saniyesi saniyesine aynı | [:81](<src/app/play/[difficulty]/[number]/game.tsx#L81>) |
| Süre detayı | 4:12 çözüm + 2 ipucu (1:00) · 1 hatalı kontrol | [:654](<src/app/play/[difficulty]/[number]/game.tsx#L654>)–656 |
| Tekrar denemede | Tekrar deneme — sıralamayı değiştirmez | [:658](<src/app/play/[difficulty]/[number]/game.tsx#L658>) |
| Düğmeler | Kütüphane · ▶ Replay · Tekrar çöz | [:662](<src/app/play/[difficulty]/[number]/game.tsx#L662>)–668 |
| Sıralama listesi | {isim} (sen) | [standings.tsx:97](<src/app/components/standings.tsx#L97>) |

### İpucu paneli — [hint-dialog.tsx](<src/app/play/[difficulty]/[number]/hint-dialog.tsx>)

| Ne | Metin | Konum |
|---|---|---|
| Başlık | Takıldın mı? 🙈 | [:43](<src/app/play/[difficulty]/[number]/hint-dialog.tsx#L43>) |
| Alt yazı | Süre durdu. İki yolun var: | [:44](<src/app/play/[difficulty]/[number]/hint-dialog.tsx#L44>) |
| 1. seçenek | Seçili kutuyu doldur / Rastgele bir kutuyu doldur · Doğru rakam yazılır · süren +30 sn · `+30 sn` | [:49](<src/app/play/[difficulty]/[number]/hint-dialog.tsx#L49>)–52 |
| 2. seçenek | {rakip}'a sor · Izgaranın fotoğrafı WhatsApp'tan gider · ceza yok, sadece biraz gurur 😏 · `bedava` | [:59](<src/app/play/[difficulty]/[number]/hint-dialog.tsx#L59>)–65 |
| Vazgeç | Vazgeç, kendim bulurum 💪 | [:70](<src/app/play/[difficulty]/[number]/hint-dialog.tsx#L70>) |
| Gönderince (oyunda) | 📸 Gönderildi — bakalım {rakip} ne diyecek 👀 / Görsel indirildi… / Paylaşılamadı — tekrar dene | [game.tsx:346](<src/app/play/[difficulty]/[number]/game.tsx#L346>)–350 |
| Bilgisayarda WhatsApp'a giden metin | Sudoku Düello · Kolay #12 — takıldım, yardım et! … | [game.tsx:343](<src/app/play/[difficulty]/[number]/game.tsx#L343>) |

### WhatsApp'a giden ızgara fotoğrafı — [board-image.ts](<src/app/play/[difficulty]/[number]/board-image.ts>)

| Ne | Metin | Konum |
|---|---|---|
| Üst yazı | Takıldım 🙈 İşaretli kutuya ne gelir? / Takıldım 🙈 Yardım et! | [:91](<src/app/play/[difficulty]/[number]/board-image.ts#L91>)–92 |
| Alt yazı | Sudoku Düello · cevabı yaz, ben dolduruyorum 😇 | [:154](<src/app/play/[difficulty]/[number]/board-image.ts#L154>) |

### Hayalet (ghost) çubuğu — [ghost.tsx](<src/app/components/ghost.tsx>)

| Ne | Metin | Konum |
|---|---|---|
| Satırlar | Sen · bitirdi · 9:31 · 0:42 gerideysin / öndesin | [:42](<src/app/components/ghost.tsx#L42>)–50 |
| Gizle / göster | Ghost'u gizle · Ghost'u göster | [:63](<src/app/components/ghost.tsx#L63>), [:73](<src/app/components/ghost.tsx#L73>) |

### Takılma haritası — [heatmap.tsx](<src/app/components/heatmap.tsx>)

| Ne | Metin | Konum |
|---|---|---|
| Başlık + açıklama | Takılma haritası · Her hücreye yazmadan önce harcanan süre. Koyu = daha uzun. Bir hücreye dokun. | [:33](<src/app/components/heatmap.tsx#L33>)–35 |
| Seçim satırı | Hücre seçilmedi · satır 4, sütun 7 · Sen 0:42 | [:24](<src/app/components/heatmap.tsx#L24>), [:98](<src/app/components/heatmap.tsx#L98>)–105 |

## Replay — [replay-viewer.tsx](<src/app/play/[difficulty]/[number]/replay/replay-viewer.tsx>)

| Ne | Metin | Konum |
|---|---|---|
| Oyuncu satırı | {isim} (sen) · 2 ipucu · sıralamada 4:12 | [:108](<src/app/play/[difficulty]/[number]/replay/replay-viewer.tsx#L108>)–116 |
| Oynat düğmesi | ❚❚ Durdur / ↻ Baştan / ▶ Oynat | [:138](<src/app/play/[difficulty]/[number]/replay/replay-viewer.tsx#L138>) |
| Açıklama satırı | son hamle · ipucuyla açılan · yanlış rakam · boşluk: oynat/durdur · ←/→: 5 sn | [:155](<src/app/play/[difficulty]/[number]/replay/replay-viewer.tsx#L155>) |
| Erişim yoksa | ← Kütüphane · Bulmacayı aç → | [replay/page.tsx:29](<src/app/play/[difficulty]/[number]/replay/page.tsx#L29>)–32 |
| Erişim yok mesajı | Replay için önce bu bulmacayı çözmelisin | [server/replay.ts:39](<src/server/replay.ts#L39>) |

## Kafa kafaya — [stats/page.tsx](<src/app/(tabs)/stats/page.tsx>)

| Ne | Metin | Konum |
|---|---|---|
| Seri cümleleri | 🔥 N düellodur kazanıyorsun · Son düelloyu kazandın · {rakip} N düellodur kazanıyor · … | [:14](<src/app/(tabs)/stats/page.tsx#L14>)–16 |
| Sonuç etiketi | 🏆 Sen · 🏆 {rakip} · Berabere | [:19](<src/app/(tabs)/stats/page.tsx#L19>) |
| Seviye satırı | N / M çözüldü | [:39](<src/app/(tabs)/stats/page.tsx#L39>) |
| Büyük skor | Sen · N düello · N berabere | [:70](<src/app/(tabs)/stats/page.tsx#L70>), [:88](<src/app/(tabs)/stats/page.tsx#L88>) |
| Tablo açıklaması + başlıklar | Seviye bazında · süreler yalnızca… · Seviye · Skor · Ortalama · En hızlı | [:96](<src/app/(tabs)/stats/page.tsx#L96>)–103 |
| Son düellolar | Son düellolar · Henüz ikinizin de çözdüğü bulmaca yok. | [:116](<src/app/(tabs)/stats/page.tsx#L116>)–119 |
| Sayfa başlığı / rakip yok | Kafa kafaya · Henüz rakip yok. | [:144](<src/app/(tabs)/stats/page.tsx#L144>)–146 |

## Yenilikler ve bildirimler

| Ne | Metin | Konum |
|---|---|---|
| Boş liste | Henüz bir şey yok. Rakibin bir bulmaca çözünce burada göreceksin. | [news/page.tsx:32](<src/app/(tabs)/news/page.tsx#L32>) |
| Zaman | az önce · N dk önce · N sa önce · N gün önce | [news/page.tsx:12](<src/app/(tabs)/news/page.tsx#L12>)–15 |
| **Bildirim cümlesi** (liste + telefon) — *testli* | {rakip} Zor #12'yi 9:31 sürede çözdü, senin sıran 👀 · — düelloyu sen kazandın 🏆 · ve düelloyu kazandı · — berabere! | [notify.ts:49](<src/core/notify.ts#L49>)–56 |
| Bildirim kutusu durumları | Kontrol ediliyor… · Bu tarayıcı… · iPhone'da bildirim için… · … | [push-toggle.tsx:102](<src/app/(tabs)/news/push-toggle.tsx#L102>)–109 |
| Bildirim kutusu başlık + düğmeler | 🔔 Bildirimler · Aç · Test · Kapat | [push-toggle.tsx:115](<src/app/(tabs)/news/push-toggle.tsx#L115>)–131 |
| Test sonucu | Test bildirimi gönderildi. / Gönderilecek abonelik bulunamadı. | [push-toggle.tsx:95](<src/app/(tabs)/news/push-toggle.tsx#L95>) |
| Telefona giden test bildirimi | Bildirimler çalışıyor 🎉 | [server/push.ts:103](<src/server/push.ts#L103>) |

## Bağlantı yok sayfası — [offline.html](<public/offline.html>)

| Ne | Metin | Konum |
|---|---|---|
| Başlık + yazı + düğme | Bağlantı yok 📡 · İnternete bağlanınca kaldığın yerden devam edersin. · Tekrar dene | [:39](<public/offline.html#L39>)–41 |

Not: bu sayfa telefonda önbellekte saklanıyor. Değiştirirsen [sw.js](<public/sw.js>)'teki `CACHE = 'sd-offline-v1'`
sürümünü bir artır (`v2`); yoksa telefonlar eski hâlini göstermeye devam eder.

## Sunucudan gelen hata mesajları (nadiren görünür)

Normal kullanımda çıkmazlar; bir şey ters giderse oyun ekranında görünebilirler.

| Metin | Konum |
|---|---|
| Boş hücre yok — ipucu için bir hücre seç | [attempts.ts:282](<src/server/attempts.ts#L282>) |
| Izgara henüz dolu değil · Bu deneme bitmiş · Oyun duraklatılmış · Bu deneme başka bir sekmede değişmiş · … | [attempts.ts:102](<src/server/attempts.ts#L102>)–305 |
| Rakip bu bulmacayı henüz çözmedi (göz) | [standings.ts:125](<src/server/standings.ts#L125>) |
| Takılma haritası için önce bu bulmacayı çözmelisin | [heatmap.ts:23](<src/server/heatmap.ts#L23>) |
| Oturum açın · Sunucu hatası · Geçersiz gövde | [api.ts:11](<src/server/api.ts#L11>)–28 |

## Görünmeyen yazılar (ekran okuyucu / yükleniyor)

Ekranda görünmezler; görme engelliler için sesli okunur. İstersen dokunma.

- Yükleniyor… · Bulmaca yükleniyor… · Replay yükleniyor… — [skeleton.tsx:27](<src/app/components/skeleton.tsx#L27>),
  [game-skeleton.tsx:19](<src/app/components/game-skeleton.tsx#L19>), [replay/loading.tsx:7](<src/app/play/[difficulty]/[number]/replay/loading.tsx#L7>)
- `aria-label="…"` ile başlayan her şey (ör. "Satır 3, sütun 5: 7", "Ana menü", "Duraklat").
