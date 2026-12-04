import { TabBar } from '@/app/components/tab-bar';
import { getCurrentUser } from '@/server/auth';
import { unreadCount } from '@/server/notifications';
import styles from './tabs.module.css';

// Kütüphane / Kafa kafaya / Yenilikler — alt menülü sayfalar (route group: adresler değişmez).
// Oyun ve replay ekranları bu grubun dışında: orada ekran ızgaraya kalsın.
export default async function TabsLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  const unread = user ? await unreadCount(user.id) : 0;
  return (
    <div className={styles.shell}>
      {children}
      {user && <TabBar unread={unread} />}
    </div>
  );
}
