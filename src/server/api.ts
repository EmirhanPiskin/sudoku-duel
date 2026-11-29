/**
 * Route handler yardımcıları: oturum kontrolü + ApiError → JSON yanıt.
 */
import { NextResponse } from 'next/server';
import { ApiError } from './attempts';
import { getCurrentUser, type User } from './auth';

export async function handle(req: Request, fn: (user: User, body: Record<string, unknown>) => Promise<unknown>) {
  try {
    const user = await getCurrentUser();
    if (!user) throw new ApiError(401, 'unauthorized', 'Oturum açın');
    // GET yan etkisiz okuma; gövde yok
    if (req.method === 'GET') return NextResponse.json(await fn(user, {}));
    // SameSite=lax çerez zaten siteler arası POST'u engelliyor; JSON zorunluluğu ek bir CSRF kemeri
    if (!req.headers.get('content-type')?.startsWith('application/json')) {
      throw new ApiError(415, 'bad_content_type', 'JSON bekleniyor');
    }
    const body = await req.json().catch(() => null);
    if (body === null || typeof body !== 'object' || Array.isArray(body)) {
      throw new ApiError(400, 'bad_request', 'Geçersiz gövde');
    }
    return NextResponse.json(await fn(user, body as Record<string, unknown>));
  } catch (err) {
    if (err instanceof ApiError) {
      return NextResponse.json({ error: err.code, message: err.message }, { status: err.status });
    }
    console.error(err);
    return NextResponse.json({ error: 'internal', message: 'Sunucu hatası' }, { status: 500 });
  }
}
