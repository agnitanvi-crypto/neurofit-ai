import { getAIInsights } from "@/lib/supabase/actions/ai-insights";
import { getAuthUser } from "@/lib/supabase/actions/profile";
import { redirect } from "next/navigation";
import { AIInsightsContent } from "./AIInsightsContent";

export default async function AIInsightsPage() {
  const user = await getAuthUser();
  
  if (!user) {
    redirect('/login');
  }

  // Get AI insights
  const insights = await getAIInsights(20);

  // Find health score (NeuroScore)
  const healthScoreInsight = insights.find(i => i.insight_type === 'health_score');
  const neuroScore = healthScoreInsight?.score || 75;

  // Find risk assessments
  const riskInsights = insights.filter(i => i.insight_type === 'risk_assessment');
  
  const heartRiskInsight = riskInsights.find(i => i.title.toLowerCase().includes('heart') || i.title.toLowerCase().includes('cardiovascular'));
  const diabetesRiskInsight = riskInsights.find(i => i.title.toLowerCase().includes('diabetes') || i.title.toLowerCase().includes('glucose'));

  const heartRisk = {
    score: heartRiskInsight?.score || 15,
    level: heartRiskInsight?.metadata?.level || (heartRiskInsight?.score && heartRiskInsight.score < 30 ? 'Low' : 'Medium'),
    trend: (heartRiskInsight?.metadata?.trend as 'improving' | 'declining' | 'stable') || 'improving',
  };

  const diabetesRisk = {
    score: diabetesRiskInsight?.score || 22,
    level: diabetesRiskInsight?.metadata?.level || (diabetesRiskInsight?.score && diabetesRiskInsight.score < 30 ? 'Low' : 'Medium'),
    trend: (diabetesRiskInsight?.metadata?.trend as 'improving' | 'declining' | 'stable') || 'stable',
  };

  // Get recommendations
  const recommendationInsights = insights
    .filter(i => i.insight_type === 'recommendation')
    .slice(0, 5)
    .map(i => ({
      id: i.id,
      title: i.title,
      description: i.content,
      priority: i.priority as 'low' | 'medium' | 'high' | 'urgent',
    }));

  return (
    <AIInsightsContent
      neuroScore={neuroScore}
      heartRisk={heartRisk}
      diabetesRisk={diabetesRisk}
      recommendations={recommendationInsights}
    />
  );
}
