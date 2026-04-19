import { getProfile, getAuthUser } from "@/lib/supabase/actions/profile";
import { getHealthMetrics } from "@/lib/supabase/actions/health-metrics";
import { getWeeklySteps, getActivities } from "@/lib/supabase/actions/activity";
import { getNutrition } from "@/lib/supabase/actions/nutrition";
import { getSleep } from "@/lib/supabase/actions/sleep";
import { getAIInsights } from "@/lib/supabase/actions/ai-insights";
import { DashboardContent } from "./DashboardContent";
import { redirect } from "next/navigation";

export default async function DashboardPage() {
  // Fast auth check (no database query)
  const user = await getAuthUser();
  
  if (!user) {
    redirect('/login');
  }
  
  // Now fetch profile data
  const profile = await getProfile();
  
  if (!profile) {
    redirect('/login');
  }

  // Fetch all data in parallel
  const [
    healthMetricsRaw,
    stepsRaw,
    nutritionWeek,
    activitiesRaw,
    sleepRaw,
    insights
  ] = await Promise.all([
    getHealthMetrics(14), // Last 14 days
    getWeeklySteps(),
    getNutrition(100), // Last 100 nutrition entries for weekly data
    getActivities(100), // Last 100 activities for calories burned
    getSleep(7), // Last 7 nights
    getAIInsights(5)
  ]);

  // Transform health metrics for weight chart
  const healthMetrics = healthMetricsRaw
    .filter(m => m.metric_type === 'weight')
    .map(m => ({
      date: m.recorded_at.split('T')[0],
      weight: Number(m.value)
    }))
    .reverse();

  // Get latest vitals
  const latestBP = healthMetricsRaw.find(m => m.metric_type === 'blood_pressure');
  const latestHR = healthMetricsRaw.find(m => m.metric_type === 'heart_rate');
  
  const latest = {
    heartRate: latestHR ? Number(latestHR.value) : null,
    systolic: latestBP ? Number(latestBP.value) : null,
    diastolic: latestBP ? Number(latestBP.value_secondary) : null,
    weight: healthMetrics.length > 0 ? healthMetrics[healthMetrics.length - 1].weight : null
  };

  // Transform steps data for bar chart
  const weeklySteps = stepsRaw.map(s => ({
    day: new Date(s.started_at).toLocaleDateString('en-US', { weekday: 'short' }),
    steps: s.steps || 0
  }));

  // Calculate calories data from actual nutrition and activity
  const caloriesData = [];
  const daysOfWeek = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const today = new Date();
  
  for (let i = 6; i >= 0; i--) {
    const date = new Date(today);
    date.setDate(date.getDate() - i);
    const dayName = daysOfWeek[date.getDay()];
    const dateStr = date.toISOString().split('T')[0];
    
    // Calculate intake from nutrition data
    const dayNutrition = nutritionWeek.filter(n => 
      n.consumed_at.startsWith(dateStr)
    );
    const intake = dayNutrition.reduce((sum, n) => sum + n.calories, 0);
    
    // Calculate burned from activities
    const dayActivities = activitiesRaw.filter(a => 
      a.started_at.startsWith(dateStr)
    );
    const burned = dayActivities.reduce((sum, a) => sum + (a.calories_burned || 0), 0);
    
    caloriesData.push({
      day: dayName,
      intake: intake || 0,
      burned: burned || 0
    });
  }

  // Get latest sleep
  const latestSleep = sleepRaw.length > 0 ? {
    hours: Number(sleepRaw[0].duration_hours).toFixed(1),
    quality: sleepRaw[0].quality_score || 0
  } : null;

  // Get NeuroScore and top insight
  const neuroScore = insights.find(i => i.insight_type === 'health_score')?.score || 84;
  const topInsight = insights.find(i => i.insight_type === 'recommendation')?.content || 
    "Keep up the great work! Your health metrics are trending positively.";

  const userData = {
    name: profile.name,
    age: profile.age,
    weight_kg: profile.weight_kg,
    height_cm: profile.height_cm
  };

  return (
    <DashboardContent
      user={userData}
      latest={latest}
      healthMetrics={healthMetrics}
      weeklySteps={weeklySteps}
      caloriesData={caloriesData}
      latestSleep={latestSleep}
      neuroScore={neuroScore}
      aiInsight={topInsight}
    />
  );
}
