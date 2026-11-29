import { ApiError } from '@/server/attempts';
import { handle } from '@/server/api';
import { revealOpponent } from '@/server/standings';

// Göz ikonu: rakip süresini aç (kalıcı)
export async function POST(req: Request, ctx: RouteContext<'/api/puzzles/[id]/reveal'>) {
  const { id } = await ctx.params;
  return handle(req, (user) => {
    const puzzleId = Number(id);
    if (!Number.isInteger(puzzleId) || puzzleId <= 0) throw new ApiError(404, 'not_found', 'Bulmaca bulunamadı');
    return revealOpponent(user.id, puzzleId);
  });
}
