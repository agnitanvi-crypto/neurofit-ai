import { getReminderSettings } from '@/lib/supabase/actions/reminders';
import { getAuthUser } from '@/lib/supabase/actions/profile';
import { redirect } from 'next/navigation';
import { RemindersContent } from './RemindersContent';

export default async function RemindersPage() {
  // Server-side auth check
  const user = await getAuthUser();
  
  if (!user) {
    redirect('/login');
  }

  // Server-side data fetching
  const reminderSettings = await getReminderSettings();

  return <RemindersContent initialSettings={reminderSettings || []} />;
}
