import { Bone, LoadingLabel } from '@/app/components/skeleton';
import sk from '@/app/components/skeleton.module.css';

// Kütüphane iskeleti — gerçek sayfanın düzeniyle aynı (başlık, skor, sıradakiler, sekmeler, kartlar)
export default function LibraryLoading() {
  return (
    <main className={`stack ${sk.fadeIn}`}>
      <LoadingLabel />
      <div className={sk.row}>
        <Bone w={150} h={24} />
        <Bone w={64} h={34} r={10} />
      </div>
      <div className="stack" style={{ marginTop: 20 }}>
        <Bone w="70%" h={34} />
        <Bone w={190} h={20} style={{ marginTop: 10 }} />
      </div>
      <Bone h={64} r={14} />
      <Bone h={68} r={14} />
      <div className={sk.grid}>
        {Array.from({ length: 12 }, (_, i) => (
          <Bone key={i} h={86} r={14} />
        ))}
      </div>
    </main>
  );
}
