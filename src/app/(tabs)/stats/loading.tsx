import { Bone, LoadingLabel } from '@/app/components/skeleton';
import sk from '@/app/components/skeleton.module.css';

export default function StatsLoading() {
  return (
    <main className={`stack ${sk.fadeIn}`}>
      <LoadingLabel />
      <Bone w="55%" h={34} />
      <Bone h={190} r={20} />
      <Bone h={300} r={20} />
    </main>
  );
}
