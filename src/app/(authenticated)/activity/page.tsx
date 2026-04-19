import { getActivities, getWeeklySteps } from "@/lib/supabase/actions/activity";
import { getAuthUser } from "@/lib/supabase/actions/profile";
import { redirect } from "next/navigation";
import { ActivityContent } from "./ActivityContent";

export default async function ActivityPage() {
  const user = await getAuthUser();
  
  if (!user) {
    redirect('/login');
  }

  // Fetch activities from last 14 days
  const activities = await getActivities(50);
  
  // Get weekly steps data
  const weeklyStepsRaw = await getWeeklySteps();

  // Calculate stats
  const now = new Date();
  const today = now.toISOString().split('T')[0];
  const sevenDaysAgo = new Date(now);
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
  
  // Filter activities from last 7 days
  const recentActivities = activities.filter(a => 
    new Date(a.started_at) >= sevenDaysAgo
  );

  // Calculate today's steps
  const todaySteps = weeklyStepsRaw
    .filter(s => s.started_at.startsWith(today))
    .reduce((sum, s) => sum + (s.steps || 0), 0);

  // Calculate total calories and duration from recent activities
  const totalCalories = recentActivities.reduce((sum, a) => sum + (a.calories_burned || 0), 0);
  const totalDuration = recentActivities.reduce((sum, a) => sum + a.duration_minutes, 0);

  // Prepare weekly steps chart data (last 7 days)
  const daysOfWeek = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const weeklyStepsData: Array<{ day: string; steps: number }> = [];
  
  for (let i = 6; i >= 0; i--) {
    const date = new Date(now);
    date.setDate(date.getDate() - i);
    const dateStr = date.toISOString().split('T')[0];
    const dayName = daysOfWeek[date.getDay()];
    
    const steps = weeklyStepsRaw
      .filter(s => s.started_at.startsWith(dateStr))
      .reduce((sum, s) => sum + (s.steps || 0), 0);
    
    weeklyStepsData.push({ day: dayName, steps });
  }

  // Calculate avg steps
  const totalSteps = weeklyStepsData.reduce((sum, d) => sum + d.steps, 0);
  const avgSteps = Math.round(totalSteps / 7);

  // Prepare calories chart data (last 7 days)
  const caloriesData: Array<{ day: string; burned: number }> = [];
  
  for (let i = 6; i >= 0; i--) {
    const date = new Date(now);
    date.setDate(date.getDate() - i);
    const dateStr = date.toISOString().split('T')[0];
    const dayName = daysOfWeek[date.getDay()];
    
    const burned = activities
      .filter(a => a.started_at.startsWith(dateStr))
      .reduce((sum, a) => sum + (a.calories_burned || 0), 0);
    
    caloriesData.push({ day: dayName, burned });
  }

  // Prepare activity logs table data (last 10 activities)
  const activityLogs = activities.slice(0, 10).map(a => ({
    id: a.id,
    date: new Date(a.started_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
    type: a.title || a.activity_type,
    duration: a.duration_minutes,
    calories: a.calories_burned || 0,
    distance: a.distance_km || 0,
  }));

  return (
    <ActivityContent
      todaySteps={todaySteps}
      totalCalories={totalCalories}
      totalDuration={totalDuration}
      avgSteps={avgSteps}
      weeklySteps={weeklyStepsData}
      caloriesData={caloriesData}
      activityLogs={activityLogs}
    />
  );
}
