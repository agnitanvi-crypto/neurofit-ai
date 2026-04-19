'use server'

import { createClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'
import { cache } from 'react'
import { updateNutritionGoals } from '@/lib/goals/auto-update'

export interface Nutrition {
  id: string
  user_id: string
  meal_type: 'breakfast' | 'lunch' | 'dinner' | 'snack'
  meal_name: string
  calories: number
  protein_g: number | null
  carbs_g: number | null
  fat_g: number | null
  fiber_g: number | null
  notes: string | null
  consumed_at: string
  created_at: string
}

// Query functions
export const getNutrition = cache(async (limit = 30): Promise<Nutrition[]> => {
  const supabase = await createClient()
  
  const { data: { user } } = await supabase.auth.getUser()
  
  if (!user) return []

  const { data, error } = await supabase
    .from('nutrition')
    .select('*')
    .eq('user_id', user.id)
    .order('consumed_at', { ascending: false })
    .limit(limit)

  if (error) {
    console.error('Error fetching nutrition:', error)
    return []
  }

  return data || []
})

export const getTodayNutrition = cache(async () => {
  const supabase = await createClient()
  
  const { data: { user } } = await supabase.auth.getUser()
  
  if (!user) return []

  const today = new Date()
  today.setHours(0, 0, 0, 0)

  const { data, error } = await supabase
    .from('nutrition')
    .select('*')
    .eq('user_id', user.id)
    .gte('consumed_at', today.toISOString())
    .order('consumed_at', { ascending: false })

  if (error) {
    console.error('Error fetching today nutrition:', error)
    return []
  }

  return data || []
})

// Server actions

export async function addMeal(formData: {
  type: string
  name: string
  calories: number
  protein: number
  carbs: number
  fats: number
  fiber: number
  notes?: string
}) {
  const supabase = await createClient()
  
  const { data: { user } } = await supabase.auth.getUser()
  
  if (!user) {
    throw new Error('Not authenticated')
  }

  const mealTypeMap: Record<string, 'breakfast' | 'lunch' | 'dinner' | 'snack'> = {
    'Breakfast': 'breakfast',
    'Lunch': 'lunch',
    'Dinner': 'dinner',
    'Snack': 'snack'
  }

  const { error } = await supabase
    .from('nutrition')
    .insert({
      user_id: user.id,
      meal_type: mealTypeMap[formData.type] || 'snack',
      meal_name: formData.name,
      calories: formData.calories,
      protein_g: formData.protein,
      carbs_g: formData.carbs,
      fat_g: formData.fats,
      fiber_g: formData.fiber,
      notes: formData.notes || null,
      consumed_at: new Date().toISOString()
    })

  if (error) {
    console.error('Error adding meal:', error)
    throw new Error('Failed to add meal')
  }

  // Auto-update nutrition goals: Calculate today's totals
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  
  const { data: todayMeals } = await supabase
    .from('nutrition')
    .select('calories, protein_g, carbs_g, fat_g')
    .eq('user_id', user.id)
    .gte('consumed_at', today.toISOString())
  
  if (todayMeals) {
    const totalCalories = todayMeals.reduce((sum, m) => sum + (m.calories || 0), 0)
    const totalProtein = todayMeals.reduce((sum, m) => sum + (m.protein_g || 0), 0)
    const totalCarbs = todayMeals.reduce((sum, m) => sum + (m.carbs_g || 0), 0)
    const totalFat = todayMeals.reduce((sum, m) => sum + (m.fat_g || 0), 0)
    
    await updateNutritionGoals({
      calories: totalCalories,
      protein: totalProtein,
      carbs: totalCarbs,
      fat: totalFat
    })
  }

  revalidatePath('/nutrition')
  return { success: true }
}
