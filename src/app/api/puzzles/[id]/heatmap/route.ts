import { ApiError } from '@/server/attempts';
import { handle } from '@/server/api';
import { getHeatmaps } from '@/server/heatmap';

// Takılma haritası: hücre başına süre (yalnızca bulmacayı çözmüş kişiye)
export async function GET(req: Request, ctx: RouteContext<'/api/puzzles/[id]/heatmap'>) {
  const { id } = await ctx.params;
  return handle(req, (user) => {
    const puzzleId = Number(id);
    if (!Number.isInteger(puzzleId) || puzzleId <= 0) throw new ApiError(404, 'not_found', 'Bulmaca bulunamadı');
    return getHeatmaps(user.id, puzzleId);
  });
}
