import { requireUser } from '@/server/auth';
import { getWelcome } from '@/server/welcome';
import { WelcomeSlides } from './welcome-slides';

export const metadata = { title: 'Hoş geldin · Sudoku Düello' };

// İlk girişte kütüphane buraya yönlendirir; sonradan da açılabilir (/welcome), yeniden göstermek zararsız.
export default async function WelcomePage() {
  const user = await requireUser();
  const data = await getWelcome(user.id);
  return <WelcomeSlides name={user.displayName} note={data.note} rival={data.rival} />;
}
