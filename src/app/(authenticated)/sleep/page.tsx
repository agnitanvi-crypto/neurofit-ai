import { getAuthUser } from "@/lib/supabase/actions/profile";
import { getSleep } from "@/lib/supabase/actions/sleep";
import { redirect } from "next/navigation";
import { SleepContent } from "./SleepContent";

export default async function SleepPage() {
  const user = await getAuthUser();
  
  if (!user) {
    redirect('/login');
  }

  // Get last 14 days of sleep data
  const sleepRecords = await getSleep(14);

  if (sleepRecords.length === 0) {
    // Return empty state
    return (
      <SleepContent
        lastNightHours={0}
        lastNightQuality={0}
        avgDuration="0.0"
        avgQuality={0}
        bestNightHours={0}
        bestNightQuality={0}
        sleepData={[]}
      />
    );
  }

  // Calculate stats
  const latest = sleepRecords[0];
  const lastNightHours = Number(latest.duration_hours.toFixed(1));
  const lastNightQuality = latest.quality_score || 0;

  const avgDuration = (sleepRecords.reduce((sum, s) => sum + s.duration_hours, 0) / sleepRecords.length).toFixed(1);
  const avgQuality = Math.round(sleepRecords.reduce((sum, s) => sum + (s.quality_score || 0), 0) / sleepRecords.length);

  const bestNightHours = Math.max(...sleepRecords.map(s => s.duration_hours));
  const bestNightQuality = Math.max(...sleepRecords.map(s => s.quality_score || 0));

  // Format data for charts
  const sleepData = sleepRecords
    .slice(0, 7) // Last 7 nights
    .reverse() // Chronological order
    .map(s => ({
      date: new Date(s.sleep_start).toISOString().split('T')[0],
      hours: Number(s.duration_hours.toFixed(1)),
      quality: s.quality_score || 0,
    }));

  return (
    <SleepContent
      lastNightHours={lastNightHours}
      lastNightQuality={lastNightQuality}
      avgDuration={avgDuration}
      avgQuality={avgQuality}
      bestNightHours={Number(bestNightHours.toFixed(1))}
      bestNightQuality={bestNightQuality}
      sleepData={sleepData}
    />
  );
}
