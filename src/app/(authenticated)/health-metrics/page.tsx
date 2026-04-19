import { getHealthMetrics } from "@/lib/supabase/actions/health-metrics";
import { getAuthUser } from "@/lib/supabase/actions/profile";
import { redirect } from "next/navigation";
import { HealthMetricsContent } from "./HealthMetricsContent";

export default async function HealthMetricsPage() {
  const user = await getAuthUser();
  
  if (!user) {
    redirect('/login');
  }

  const metricsRaw = await getHealthMetrics(30);

  // Group by date and type
  const dataByDate: Record<string, any> = {};
  
  metricsRaw.forEach(m => {
    const date = m.recorded_at.split('T')[0];
    if (!dataByDate[date]) {
      dataByDate[date] = { date };
    }
    
    if (m.metric_type === 'weight') {
      dataByDate[date].weight = Number(m.value);
    } else if (m.metric_type === 'heart_rate') {
      dataByDate[date].heartRate = Number(m.value);
    } else if (m.metric_type === 'blood_pressure') {
      dataByDate[date].systolic = Number(m.value);
      dataByDate[date].diastolic = Number(m.value_secondary);
    } else if (m.metric_type === 'blood_glucose') {
      dataByDate[date].sugar = Number(m.value);
    }
  });

  const healthMetrics = Object.values(dataByDate).sort((a, b) => 
    a.date.localeCompare(b.date)
  );

  return <HealthMetricsContent initialData={healthMetrics} />;
}
