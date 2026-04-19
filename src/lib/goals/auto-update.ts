/**
 * Goal Auto-Update System
 * 
 * Automatically updates user goal progress when health data is logged.
 * Call these functions after successfully saving health metrics.
 */

import { createClient } from '@/lib/supabase/server';
import { revalidatePath } from 'next/cache';
import { notifyGoalAchievement } from '@/lib/notifications/generators';

/**
 * Update step goals based on today's total steps
 * @example await updateStepGoals(10500); // After logging activity
 */
export async function updateStepGoals(totalStepsToday: number) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  
  if (!user) return;

  // Find active step-related goals
  const { data: goals } = await supabase
    .from('goals')
    .select('*')
    .eq('user_id', user.id)
    .eq('status', 'active')
    .or('goal_type.eq.exercise,unit.ilike.%steps%')
    .gte('target_date', new Date().toISOString());

  if (!goals || goals.length === 0) return;

  // Update each goal's current value
  for (const goal of goals) {
    await supabase
      .from('goals')
      .update({ 
        current_value: totalStepsToday,
        updated_at: new Date().toISOString()
      })
      .eq('id', goal.id);

    // Check if goal is achieved
    if (totalStepsToday >= goal.target_value && goal.status !== 'completed') {
      await supabase
        .from('goals')
        .update({ status: 'completed' })
        .eq('id', goal.id);

      // Send achievement notification
      await notifyGoalAchievement(
        user.id,
        goal.name || 'Daily Steps',
        `${totalStepsToday.toLocaleString()} steps`
      );
    }
  }

  revalidatePath('/goals');
}

/**
 * Update weight goals based on latest weight entry
 * @example await updateWeightGoals(72.5); // After logging weight in health metrics
 */
export async function updateWeightGoals(currentWeight: number) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  
  if (!user) return;

  // Find active weight-related goals
  const { data: goals } = await supabase
    .from('goals')
    .select('*')
    .eq('user_id', user.id)
    .eq('status', 'active')
    .or('goal_type.eq.weight_loss,goal_type.eq.weight_gain')
    .gte('target_date', new Date().toISOString());

  if (!goals || goals.length === 0) return;

  // Update each goal's current value
  for (const goal of goals) {
    await supabase
      .from('goals')
      .update({ 
        current_value: currentWeight,
        updated_at: new Date().toISOString()
      })
      .eq('id', goal.id);

    // Check if goal is achieved
    const achieved = goal.goal_type === 'weight_loss' 
      ? currentWeight <= goal.target_value
      : currentWeight >= goal.target_value;

    if (achieved && goal.status !== 'completed') {
      await supabase
        .from('goals')
        .update({ status: 'completed' })
        .eq('id', goal.id);
      
      // Send achievement notification
      await notifyGoalAchievement(
        user.id,
        goal.name || 'Weight Goal',
        `${currentWeight} ${goal.unit}`
      );
    }
  }

  revalidatePath('/goals');
}

/**
 * Update sleep goals based on last night's sleep hours
 * @example await updateSleepGoals(7.5); // After logging sleep
 */
export async function updateSleepGoals(hoursSlept: number) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  
  if (!user) return;

  // Find active sleep-related goals
  const { data: goals } = await supabase
    .from('goals')
    .select('*')
    .eq('user_id', user.id)
    .eq('status', 'active')
    .eq('goal_type', 'sleep')
    .gte('target_date', new Date().toISOString());

  if (!goals || goals.length === 0) return;

  // Update each goal's current value
  for (const goal of goals) {
    await supabase
      .from('goals')
      .update({ 
        current_value: hoursSlept,
        updated_at: new Date().toISOString()
      })
      .eq('id', goal.id);

    // Check if goal is achieved
    if (hoursSlept >= goal.target_value && goal.status !== 'completed') {
      await supabase
        .from('goals')
        .update({ status: 'completed' })
        .eq('id', goal.id);
      
      // Send achievement notification
      await notifyGoalAchievement(
        user.id,
        goal.name || 'Sleep Goal',
        `${hoursSlept.toFixed(1)} hours`
      );
    }
  }

  revalidatePath('/goals');
}

/**
 * Update nutrition goals (calories, protein, etc.)
 * @example await updateNutritionGoals({ calories: 2100, protein: 120 });
 */
export async function updateNutritionGoals(nutrition: {
  calories?: number;
  protein?: number;
  carbs?: number;
  fat?: number;
}) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  
  if (!user) return;

  // Find active nutrition-related goals
  const { data: goals } = await supabase
    .from('goals')
    .select('*')
    .eq('user_id', user.id)
    .eq('status', 'active')
    .eq('goal_type', 'nutrition')
    .gte('target_date', new Date().toISOString());

  if (!goals || goals.length === 0) return;

  // Update matching nutrition goals
  for (const goal of goals) {
    const unitLower = goal.unit.toLowerCase();
    let currentValue: number | undefined;

    if (unitLower.includes('calorie') && nutrition.calories) {
      currentValue = nutrition.calories;
    } else if (unitLower.includes('protein') && nutrition.protein) {
      currentValue = nutrition.protein;
    } else if (unitLower.includes('carb') && nutrition.carbs) {
      currentValue = nutrition.carbs;
    } else if (unitLower.includes('fat') && nutrition.fat) {
      currentValue = nutrition.fat;
    }

    if (currentValue !== undefined) {
      await supabase
        .from('goals')
        .update({ 
          current_value: currentValue,
          updated_at: new Date().toISOString()
        })
        .eq('id', goal.id);

      // Check if goal is achieved
      if (currentValue >= goal.target_value && goal.status !== 'completed') {
        await supabase
          .from('goals')
          .update({ status: 'completed' })
          .eq('id', goal.id);
        
        // Send achievement notification
        await notifyGoalAchievement(
          user.id,
          goal.name || 'Nutrition Goal',
          `${currentValue} ${goal.unit}`
        );
      }
    }
  }

  revalidatePath('/goals');
}

/**
 * Update hydration goals (water intake)
 * @example await updateHydrationGoals(2.3); // 2.3 liters today
 */
export async function updateHydrationGoals(litersToday: number) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  
  if (!user) return;

  // Find active hydration goals
  const { data: goals } = await supabase
    .from('goals')
    .select('*')
    .eq('user_id', user.id)
    .eq('status', 'active')
    .eq('goal_type', 'hydration')
    .gte('target_date', new Date().toISOString());

  if (!goals || goals.length === 0) return;

  // Update each goal's current value
  for (const goal of goals) {
    await supabase
      .from('goals')
      .update({ 
        current_value: litersToday,
        updated_at: new Date().toISOString()
      })
      .eq('id', goal.id);

    // Check if goal is achieved
    if (litersToday >= goal.target_value && goal.status !== 'completed') {
      await supabase
        .from('goals')
        .update({ status: 'completed' })
        .eq('id', goal.id);
      
      // Send achievement notification
      await notifyGoalAchievement(
        user.id,
        goal.name || 'Hydration Goal',
        `${litersToday.toFixed(1)} liters`
      );
    }
  }

  revalidatePath('/goals');
}

/**
 * Update exercise/workout goals
 * @example await updateExerciseGoals({ sessionsThisWeek: 4, minutesToday: 45 });
 */
export async function updateExerciseGoals(data: {
  sessionsThisWeek?: number;
  minutesToday?: number;
  caloriesBurned?: number;
}) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  
  if (!user) return;

  // Find active exercise goals
  const { data: goals } = await supabase
    .from('goals')
    .select('*')
    .eq('user_id', user.id)
    .eq('status', 'active')
    .eq('goal_type', 'exercise')
    .gte('target_date', new Date().toISOString());

  if (!goals || goals.length === 0) return;

  // Update matching exercise goals
  for (const goal of goals) {
    const unitLower = goal.unit.toLowerCase();
    let currentValue: number | undefined;

    if (unitLower.includes('session') && data.sessionsThisWeek) {
      currentValue = data.sessionsThisWeek;
    } else if (unitLower.includes('minute') && data.minutesToday) {
      currentValue = data.minutesToday;
    } else if (unitLower.includes('calorie') && data.caloriesBurned) {
      currentValue = data.caloriesBurned;
    }

    if (currentValue !== undefined) {
      await supabase
        .from('goals')
        .update({ 
          current_value: currentValue,
          updated_at: new Date().toISOString()
        })
        .eq('id', goal.id);

      // Check if goal is achieved
      if (currentValue >= goal.target_value && goal.status !== 'completed') {
        await supabase
          .from('goals')
          .update({ status: 'completed' })
          .eq('id', goal.id);
        
        // Send achievement notification
        await notifyGoalAchievement(
          user.id,
          goal.name || 'Exercise Goal',
          `${currentValue} ${goal.unit}`
        );
      }
    }
  }

  revalidatePath('/goals');
}

// =============================================================================
// USAGE EXAMPLES
// =============================================================================

/*
// In your health data logging functions, add these calls:

// 1. After logging activity/steps:
import { updateStepGoals } from '@/lib/goals/auto-update';

async function logActivity(steps: number) {
  // ... save activity to database
  await updateStepGoals(steps); // ← Auto-update goals
}

// 2. After logging weight:
import { updateWeightGoals } from '@/lib/goals/auto-update';

async function logWeight(weight: number) {
  // ... save weight to database
  await updateWeightGoals(weight); // ← Auto-update goals
}

// 3. After logging sleep:
import { updateSleepGoals } from '@/lib/goals/auto-update';

async function logSleep(hours: number) {
  // ... save sleep to database
  await updateSleepGoals(hours); // ← Auto-update goals
}

// 4. After logging nutrition:
import { updateNutritionGoals } from '@/lib/goals/auto-update';

async function logMeal(meal: Meal) {
  // ... save meal to database
  await updateNutritionGoals({
    calories: totalCalsToday,
    protein: totalProteinToday
  }); // ← Auto-update goals
}
*/
