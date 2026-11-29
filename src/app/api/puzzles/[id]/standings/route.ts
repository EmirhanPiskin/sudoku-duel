import { ApiError } from '@/server/attempts';
import { handle } from '@/server/api';
import { getPuzzleStandings } from '@/server/standings';

// Bulmacanın sıralaması — rakip süresi görünürlük kuralına göre süzülmüş
export async function GET(req: Request, ctx: RouteContext<'/api/puzzles/[id]/standings'>) {
  const { id } = await ctx.params;
  return handle(req, (user) => {
    const puzzleId = Number(id);
    if (!Number.isInteger(puzzleId) || puzzleId <= 0) throw new ApiError(404, 'not_found', 'Bulmaca bulunamadı');
    return getPuzzleStandings(user.id, puzzleId);
  });
}
