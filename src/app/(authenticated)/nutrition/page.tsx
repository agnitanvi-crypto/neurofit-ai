import { getAuthUser } from "@/lib/supabase/actions/profile";
import { getNutrition, getTodayNutrition } from "@/lib/supabase/actions/nutrition";
import { redirect } from "next/navigation";
import { NutritionContent } from "./NutritionContent";

export default async function NutritionPage() {
  const user = await getAuthUser();
  
  if (!user) {
    redirect('/login');
  }

  // Get today's nutrition data
  const todayNutritionRaw = await getTodayNutrition();

  // Calculate totals
  const totalCalories = todayNutritionRaw.reduce((sum, n) => sum + n.calories, 0);
  
  const macroBreakdown = {
    protein: Math.round(todayNutritionRaw.reduce((sum, n) => sum + (n.protein_g || 0), 0)),
    carbs: Math.round(todayNutritionRaw.reduce((sum, n) => sum + (n.carbs_g || 0), 0)),
    fats: Math.round(todayNutritionRaw.reduce((sum, n) => sum + (n.fat_g || 0), 0)),
    fiber: Math.round(todayNutritionRaw.reduce((sum, n) => sum + (n.fiber_g || 0), 0)),
  };

  // Format meals for display
  const todayMeals = todayNutritionRaw.map(n => ({
    id: n.id,
    type: n.meal_type.charAt(0).toUpperCase() + n.meal_type.slice(1),
    name: n.meal_name,
    calories: n.calories,
    protein: Math.round(n.protein_g || 0),
    carbs: Math.round(n.carbs_g || 0),
    fats: Math.round(n.fat_g || 0),
  }));

  return (
    <NutritionContent
      totalCalories={totalCalories}
      macroBreakdown={macroBreakdown}
      todayMeals={todayMeals}
    />
  );
}
