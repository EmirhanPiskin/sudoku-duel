import { handle } from '@/server/api';
import { markRead } from '@/server/notifications';

// Yenilikler listesi görüntülenince: {upTo} id'ye kadar okundu
export async function POST(req: Request) {
  return handle(req, (user, body) => markRead(user.id, String(body.upTo ?? '')));
}
