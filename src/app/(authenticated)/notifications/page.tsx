import { getNotifications } from '@/lib/supabase/actions/notifications';
import { getAuthUser } from '@/lib/supabase/actions/profile';
import { redirect } from 'next/navigation';
import { NotificationsContent } from './NotificationsContent';

export const dynamic = 'force-dynamic';

export default async function NotificationsPage() {
  // Server-side auth check
  const user = await getAuthUser();
  
  if (!user) {
    redirect('/login');
  }

  // Server-side data fetching - no loading state needed
  const notifications = await getNotifications(100);

  return <NotificationsContent initialNotifications={notifications || []} />;
}
