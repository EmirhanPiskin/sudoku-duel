import { ApiError } from '@/server/attempts';
import { handle } from '@/server/api';
import { getGhosts } from '@/server/ghost';

// Ghost modu: süresi bana görünen rakiplerin ilerleme çizelgesi
export async function GET(req: Request, ctx: RouteContext<'/api/puzzles/[id]/ghosts'>) {
  const { id } = await ctx.params;
  return handle(req, (user) => {
    const puzzleId = Number(id);
    if (!Number.isInteger(puzzleId) || puzzleId <= 0) throw new ApiError(404, 'not_found', 'Bulmaca bulunamadı');
    return getGhosts(user.id, puzzleId);
  });
}
