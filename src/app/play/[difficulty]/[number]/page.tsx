import { notFound } from 'next/navigation';
import { DIFFICULTIES, DIFFICULTY_LABEL_TR, type Difficulty } from '@/core/difficulty';
import { requireUser } from '@/server/auth';
import { queryOne } from '@/server/db';
import { getPuzzleStandings } from '@/server/standings';
import { Game } from './game';

export default async function PlayPage({ params }: PageProps<'/play/[difficulty]/[number]'>) {
  const user = await requireUser();
  const { difficulty, number } = await params;
  const n = Number(number);
  if (!DIFFICULTIES.includes(difficulty as Difficulty) || !Number.isInteger(n)) notFound();

  // Yalnızca givens — çözüm istemciye hiç gitmez
  const p = await queryOne<{ id: number; givens: string }>(
    'SELECT id, givens FROM puzzles WHERE difficulty = $1 AND number = $2',
    [difficulty, n],
  );
  if (!p) notFound();

  const label = `${DIFFICULTY_LABEL_TR[difficulty as Difficulty]} #${n}`;
  // key: aynı bileşen başka bulmacaya geçerken durumu sıfırlasın
  const standings = await getPuzzleStandings(user.id, p.id);
  return <Game key={p.id} puzzle={{ id: p.id, label, givens: p.givens, difficulty, number: n }} initialStandings={standings} />;
}

export async function generateMetadata({ params }: PageProps<'/play/[difficulty]/[number]'>) {
  const { difficulty, number } = await params;
  const label = DIFFICULTY_LABEL_TR[difficulty as Difficulty];
  return { title: label ? `${label} #${number} · Sudoku Düello` : 'Sudoku Düello' };
}
