import { getAuthUser } from "@/lib/supabase/actions/profile";
import { getGoals } from "@/lib/supabase/actions/goals";
import { redirect } from "next/navigation";
import { GoalsContent } from "./GoalsContent";

export default async function GoalsPage() {
  const user = await getAuthUser();
  
  if (!user) {
    redirect('/login');
  }

  // Get user's goals
  const goalsRaw = await getGoals();

  // Icon mapping based on goal type
  const getIcon = (goalType: string): string => {
    const map: Record<string, string> = {
      weight_loss: 'scale',
      weight_gain: 'scale',
      exercise: 'footprints',
      sleep: 'moon',
      hydration: 'droplets',
      nutrition: 'scale',
    };
    return map[goalType] || 'scale';
  };

  // Calculate progress for each goal
  const goals = goalsRaw.map(g => {
    let progress = 0;
    
    if (g.goal_type === 'weight_loss') {
      // For weight loss, assume progress based on current vs target
      // If current < target, we're making progress
      const percentToTarget = (g.current_value / g.target_value) * 100;
      progress = Math.max(0, Math.min(100, 100 - percentToTarget + 100));
    } else {
      // For other goals, standard progress
      progress = Math.min(100, (g.current_value / g.target_value) * 100);
    }

    return {
      id: g.id,
      title: g.title,
      current: g.current_value,
      target: g.target_value,
      unit: g.unit || '',
      icon: getIcon(g.goal_type),
      progress,
    };
  });

  return <GoalsContent goals={goals} />;
}
