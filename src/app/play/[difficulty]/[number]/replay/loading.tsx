import { Bone, LoadingLabel } from '@/app/components/skeleton';
import sk from '@/app/components/skeleton.module.css';

export default function ReplayLoading() {
  return (
    <main className={`${sk.gamePage} ${sk.fadeIn}`} style={{ maxWidth: 960 }}>
      <LoadingLabel text="Replay yükleniyor…" />
      <div className={sk.row}>
        <Bone w={160} h={26} />
        <Bone w={56} h={22} />
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
        <Bone h="auto" r={10} style={{ aspectRatio: 1 }} />
        <Bone h="auto" r={10} style={{ aspectRatio: 1 }} />
      </div>
      <Bone h={8} r={999} />
      <Bone w={220} h={38} r={10} />
    </main>
  );
}
