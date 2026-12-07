'use client';

import { useEffect, useRef, useState } from 'react';
import { nameSuffix } from '@/core/notify';
import { BrandMark } from '@/app/components/brand';
import { Confetti } from '@/app/components/confetti';
import { LilyDecor } from '@/app/components/lilies';
import { finishWelcome } from './actions';
import styles from './welcome.module.css';

interface Props {
  name: string;
  note: string | null;
  rival: { displayName: string; solved: number } | null;
}

const SLIDES = 4;

/**
 * İlk giriş "hoş geldin" — 4 sayfa, yatay kaydırma (scroll-snap: iPhone'da doğal parmak hareketi, kütüphane yok).
 * 1 karşılama + rakibin notu · 2 kurallar · 3 düello · 4 hazır mısın (Ana Ekrana Ekle + başla).
 */
export function WelcomeSlides({ name, note, rival }: Props) {
  const track = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);
  const [install, setInstall] = useState<'ios' | 'other' | null>(null);
  const [mounted, setMounted] = useState(false); // konfeti Math.random kullanır → yalnızca istemcide (hydration farkı olmasın)

  // Ana ekrandan açılmadıysa son sayfada "Ana Ekrana Ekle" adımları
  useEffect(() => {
    setMounted(true);
    const standalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      (navigator as Navigator & { standalone?: boolean }).standalone === true;
    if (!standalone) setInstall(/iPhone|iPad|iPod/.test(navigator.userAgent) ? 'ios' : 'other');
  }, []);

  const onScroll = () => {
    const el = track.current;
    if (el) setIndex(Math.round(el.scrollLeft / el.clientWidth));
  };
  const go = (i: number) => {
    const el = track.current;
    el?.scrollTo({ left: i * el.clientWidth, behavior: 'smooth' });
  };

  const r = rival?.displayName;

  return (
    <main className={styles.page}>
      <LilyDecor />
      <form action={finishWelcome} className={styles.skip}>
        <input type="hidden" name="dest" value="/" />
        {index < SLIDES - 1 && (
          <button type="submit" className={styles.skipBtn}>
            Atla
          </button>
        )}
      </form>

      <div ref={track} className={styles.track} onScroll={onScroll}>
        {/* 1 — Karşılama */}
        <section className={styles.slide} aria-label="Hoş geldin">
          {mounted && index === 0 && <Confetti pieces={70} />}
          <div className={styles.markPop}>
            <BrandMark size={96} />
          </div>
          <h1 className={styles.hello}>
            Hoş geldin,
            <br />
            <span className={styles.name}>{name}!</span> 🎉
          </h1>
          <p className={styles.lead}>
            {r ? (
              <>
                <strong>{r}</strong> seni bir sudoku düellosuna çağırıyor. Aynı bulmacalar — kim daha hızlı?
              </>
            ) : (
              'Aynı bulmacalar — kim daha hızlı?'
            )}
          </p>
          {note && r && (
            <figure className={styles.note}>
              <figcaption>
                💌 {r}
                {nameSuffix(r, 'abl')} bir not
              </figcaption>
              <blockquote>{note}</blockquote>
            </figure>
          )}
        </section>

        {/* 2 — Kurallar */}
        <section className={styles.slide} aria-label="Kurallar">
          <h2 className={styles.title}>Kurallar basit</h2>
          <ul className={styles.list}>
            <Item icon="🧩" title="150 bulmaca, 3 seviye">
              Kolay, Orta, Zor — her seviyede 50 tane. İkiniz de aynılarını çözüyorsunuz.
            </Item>
            <Item icon="⏱️" title="Süre hile yapmaz">
              Saat sunucuda tutulur. Uygulamadan çıkınca oyun kendiliğinden durur.
            </Item>
            <Item icon="🥇" title="İlk deneme sayılır">
              Tekrar çözebilirsin ama sıralamaya yalnızca ilk denemen girer.
            </Item>
            <Item icon="💡" title="Takılırsan">
              İpucu +30 sn{r ? <> — ya da {r}{nameSuffix(r, 'dat')} sor, bedava 😏</> : '.'}
            </Item>
            <Item icon="✅" title="Hata göstergesi yok">
              Yanlış rakam kırmızı yanmaz. Izgara dolunca “Bitir”e bas, kontrol orada.
            </Item>
          </ul>
        </section>

        {/* 3 — Düello */}
        <section className={styles.slide} aria-label="Düello">
          <h2 className={styles.title}>Kafa kafaya</h2>
          <ul className={styles.list}>
            <Item icon="🙈" title="Süreler gizli">
              Rakibinin süresi sen o bulmacayı çözene kadar gizli. Çok merak edersen göz ikonu var 👁
            </Item>
            <Item icon="👻" title="Hayalet modu">
              Sen çözerken onun ilerlemesi yanında akar — önde misin, geride mi?
            </Item>
            <Item icon="▶️" title="Replay">
              İkiniz de çözünce birbirinizin çözümünü hızlandırılmış izleyin.
            </Item>
            <Item icon="🔥" title="“Sıran!”">
              O çözdüyse kartta “Sıran!” yazar. Kafa kafaya sekmesinde skor tutulur.
            </Item>
          </ul>
          {r && (
            <div className={styles.stat}>
              {rival!.solved > 0 ? (
                <>
                  <span className={styles.statNum}>{rival!.solved}</span>
                  <span>
                    {r} şimdiden <strong>{rival!.solved} bulmaca</strong> çözdü.
                    <br />
                    Yetiş bakalım 😏
                  </span>
                </>
              ) : (
                <>
                  <span className={styles.statNum}>0</span>
                  <span>
                    {r} henüz hiç çözmedi. <strong>İlk sen başla!</strong> 🏁
                  </span>
                </>
              )}
            </div>
          )}
        </section>

        {/* 4 — Hazır mısın */}
        <section className={styles.slide} aria-label="Başla">
          <h2 className={styles.title}>Hazır mısın?</h2>
          {install === 'ios' && (
            <div className={styles.install}>
              <strong>Önce bir ipucu 📲</strong>
              <ol>
                <li>
                  Safari’de alttaki <span className={styles.key}>Paylaş ⬆︎</span> düğmesine dokun
                </li>
                <li>
                  <span className={styles.key}>Ana Ekrana Ekle</span>’yi seç
                </li>
                <li>Ana ekrandaki ikondan aç — tam ekran, uygulama gibi</li>
              </ol>
              <span className={styles.installNote}>Oradan açınca bir kez daha giriş yapman gerekebilir.</span>
            </div>
          )}
          {install === 'other' && (
            <div className={styles.install}>
              <strong>İpucu 📲</strong>
              <span>Tarayıcı menüsünden “Ana ekrana ekle” ile uygulama gibi açabilirsin.</span>
            </div>
          )}
          <form action={finishWelcome} className={styles.actions}>
            <button type="submit" name="dest" value="/play/easy/1" className={styles.primary}>
              Kolay #1 ile başla →
            </button>
            <button type="submit" name="dest" value="/" className={styles.secondary}>
              Kütüphaneye git
            </button>
          </form>
        </section>
      </div>

      <nav className={styles.footer} aria-label="Sayfalar">
        <div className={styles.dots}>
          {Array.from({ length: SLIDES }, (_, i) => (
            <button
              key={i}
              type="button"
              className={`${styles.dot} ${i === index ? styles.dotOn : ''}`}
              onClick={() => go(i)}
              aria-label={`${i + 1}. sayfa`}
              aria-current={i === index ? 'step' : undefined}
            />
          ))}
        </div>
        {index < SLIDES - 1 && (
          <button type="button" className={styles.next} onClick={() => go(index + 1)}>
            {index === 0 ? 'Hadi bakalım →' : 'İleri →'}
          </button>
        )}
      </nav>
    </main>
  );
}

function Item({ icon, title, children }: { icon: string; title: string; children: React.ReactNode }) {
  return (
    <li className={styles.item}>
      <span className={styles.itemIcon} aria-hidden>
        {icon}
      </span>
      <span>
        <strong>{title}</strong>
        <span className={styles.itemText}>{children}</span>
      </span>
    </li>
  );
}
