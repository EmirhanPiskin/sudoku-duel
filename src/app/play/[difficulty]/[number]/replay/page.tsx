import Link from 'next/link';
import { notFound } from 'next/navigation';
import { DIFFICULTIES, DIFFICULTY_LABEL_TR, type Difficulty } from '@/core/difficulty';
import { ApiError } from '@/server/attempts';
import { requireUser } from '@/server/auth';
import { queryOne } from '@/server/db';
import { getReplay, type ReplayData } from '@/server/replay';
import { ReplayViewer } from './replay-viewer';

export default async function ReplayPage({ params }: PageProps<'/play/[difficulty]/[number]/replay'>) {
  const user = await requireUser();
  const { difficulty, number } = await params;
  const n = Number(number);
  if (!DIFFICULTIES.includes(difficulty as Difficulty) || !Number.isInteger(n)) notFound();
  const p = await queryOne<{ id: number; givens: string }>(
    'SELECT id, givens FROM puzzles WHERE difficulty = $1 AND number = $2',
    [difficulty, n],
  );
  if (!p) notFound();
  const label = `${DIFFICULTY_LABEL_TR[difficulty as Difficulty]} #${n}`;

  let data: ReplayData;
  try {
    data = await getReplay(user.id, p.id);
  } catch (e) {
    if (!(e instanceof ApiError)) throw e;
    return (
      <main className="stack">
        <Link href={`/?d=${difficulty}`} className="muted">← Kütüphane</Link>
        <h1>{label} · Replay</h1>
        <p>{e.message}</p>
        <Link href={`/play/${difficulty}/${n}`}>Bulmacayı aç →</Link>
      </main>
    );
  }

  return <ReplayViewer label={label} difficulty={difficulty} number={n} givens={p.givens} solution={data.solution} players={data.players} />;
}

export async function generateMetadata({ params }: PageProps<'/play/[difficulty]/[number]/replay'>) {
  const { difficulty, number } = await params;
  const label = DIFFICULTY_LABEL_TR[difficulty as Difficulty];
  return { title: label ? `${label} #${number} · Replay` : 'Replay' };
}
