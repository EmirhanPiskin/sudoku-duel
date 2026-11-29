import { ApiError, openAttempt } from '@/server/attempts';
import { handle } from '@/server/api';

// GET değil POST: deneme başlatmak yan etkili, prefetch/önbellek tetiklememeli
export async function POST(req: Request, ctx: RouteContext<'/api/puzzles/[id]/open'>) {
  const { id } = await ctx.params;
  return handle(req, (user, body) => {
    const puzzleId = Number(id);
    if (!Number.isInteger(puzzleId) || puzzleId <= 0) throw new ApiError(404, 'not_found', 'Bulmaca bulunamadı');
    return openAttempt(user.id, puzzleId, body.again === true);
  });
}
