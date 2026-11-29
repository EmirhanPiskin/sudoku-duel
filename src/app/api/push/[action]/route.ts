import { ApiError } from '@/server/attempts';
import { handle } from '@/server/api';
import { deleteSubscription, pushTest, saveSubscription, vapidPublicKey } from '@/server/push';

// GET key → VAPID genel anahtarı (null = sunucuda push kapalı)
export async function GET(req: Request, ctx: RouteContext<'/api/push/[action]'>) {
  const { action } = await ctx.params;
  return handle(req, () => {
    if (action !== 'key') throw new ApiError(404, 'not_found', 'Bilinmeyen işlem');
    return Promise.resolve({ publicKey: vapidPublicKey() });
  });
}

// POST subscribe {subscription} | unsubscribe {endpoint} | test
export async function POST(req: Request, ctx: RouteContext<'/api/push/[action]'>) {
  const { action } = await ctx.params;
  return handle(req, (user, body) => {
    switch (action) {
      case 'subscribe':
        return saveSubscription(user.id, body.subscription as never, req.headers.get('user-agent'));
      case 'unsubscribe':
        return deleteSubscription(user.id, body.endpoint);
      case 'test':
        return pushTest(user.id);
      default:
        throw new ApiError(404, 'not_found', 'Bilinmeyen işlem');
    }
  });
}
