'use server';

import { redirect } from 'next/navigation';
import { requireUser } from '@/server/auth';
import { markWelcomed } from '@/server/welcome';

const DESTINATIONS = new Set(['/', '/play/easy/1']);

/** Hoş geldin bitti (ya da atlandı): bir daha gösterme, seçilen yere git. */
export async function finishWelcome(formData: FormData) {
  const user = await requireUser();
  await markWelcomed(user.id);
  const dest = String(formData.get('dest') ?? '/');
  redirect(DESTINATIONS.has(dest) ? dest : '/'); // açık yönlendirme olmasın
}
