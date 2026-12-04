import { Bone, LoadingLabel } from './skeleton';
import sk from './skeleton.module.css';

/**
 * Oyun ekranı iskeleti: sayfa (loading.tsx) ve oyun bileşeni (deneme açılırken) ortak kullanır.
 * `inline` → yalnızca ızgara + kontroller (üst başlık gerçek bileşende zaten var).
 */
export function GameSkeleton({ inline = false }: { inline?: boolean }) {
  const board = (
    <div className={sk.board}>
      {Array.from({ length: 9 }, (_, i) => (
        <Bone key={i} h="100%" r={4} />
      ))}
    </div>
  );
  if (inline) return board;
  return (
    <main className={`${sk.gamePage} ${sk.fadeIn}`}>
      <LoadingLabel text="Bulmaca yükleniyor…" />
      <div className={sk.row}>
        <Bone w={130} h={26} />
        <Bone w={90} h={40} r={10} />
      </div>
      <Bone w={170} h={20} />
      {board}
      <div className={sk.tools}>
        {Array.from({ length: 4 }, (_, i) => (
          <Bone key={i} h={54} r={10} />
        ))}
      </div>
      <div className={sk.pad}>
        {Array.from({ length: 9 }, (_, i) => (
          <Bone key={i} h={58} r={10} />
        ))}
      </div>
      <Bone h={50} r={10} />
    </main>
  );
}
