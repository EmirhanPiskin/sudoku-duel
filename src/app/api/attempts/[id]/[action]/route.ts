import { after } from 'next/server';
import { ApiError, finish, hint, pause, recordMoves, resume, type SeqMove } from '@/server/attempts';
import { handle } from '@/server/api';
import { pushRivalSolved } from '@/server/push';

export async function POST(req: Request, ctx: RouteContext<'/api/attempts/[id]/[action]'>) {
  const { id, action } = await ctx.params;
  return handle(req, async (user, body) => {
    switch (action) {
      case 'moves':
        return recordMoves(user.id, id, body.moves as SeqMove[], body.pause === true);
      case 'pause':
        return pause(user.id, id);
      case 'resume':
        return resume(user.id, id);
      case 'hint':
        return hint(user.id, id, Number(body.seq), typeof body.cell === 'number' ? body.cell : null);
      case 'finish': {
        const result = await finish(user.id, id);
        // İlk denemede çözüldüyse trigger bildirim satırlarını açtı; push'u yanıt döndükten sonra gönder
        if (result.correct && result.view.isFirstAttempt) {
          after(() => pushRivalSolved(result.view.attemptId).catch((e) => console.error('push', e)));
        }
        return result;
      }
      default:
        throw new ApiError(404, 'not_found', 'Bilinmeyen işlem');
    }
  });
}
