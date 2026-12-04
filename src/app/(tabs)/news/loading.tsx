import { Bone, LoadingLabel } from '@/app/components/skeleton';
import sk from '@/app/components/skeleton.module.css';

export default function NewsLoading() {
  return (
    <main className={`stack ${sk.fadeIn}`}>
      <LoadingLabel />
      <Bone w="50%" h={34} />
      <Bone h={72} r={20} />
      {Array.from({ length: 4 }, (_, i) => (
        <Bone key={i} h={58} r={14} />
      ))}
    </main>
  );
}
