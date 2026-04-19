'use server'

import { createClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'
import { cache } from 'react'
import { updateStepGoals, updateExerciseGoals } from '@/lib/goals/auto-update'

export interface Activity {
  id: string
  user_id: string
  activity_type: 'running' | 'cycling' | 'swimming' | 'walking' | 'gym' | 'yoga' | 'sports' | 'other'
  title: string
  duration_minutes: number
  calories_burned: number | null
  distance_km: number | null
  steps: number | null
  intensity: 'low' | 'moderate' | 'high' | 'very_high' | null
  notes: string | null
  started_at: string
  created_at: string
}

// Query functions
export const getActivities = cache(async (limit = 30): Promise<Activity[]> => {
  const supabase = await createClient()
  
  const { data: { user } } = await supabase.auth.getUser()
  
  if (!user) return []

  const { data, error } = await supabase
    .from('activities')
    .select('*')
    .eq('user_id', user.id)
    .order('started_at', { ascending: false })
    .limit(limit)

  if (error) {
    console.error('Error fetching activities:', error)
    return []
  }

  return data || []
})

export const getWeeklySteps = cache(async () => {
  const supabase = await createClient()
  
  const { data: { user } } = await supabase.auth.getUser()
  
  if (!user) return []

  const sevenDaysAgo = new Date()
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7)

  const { data, error } = await supabase
    .from('activities')
    .select('started_at, steps')
    .eq('user_id', user.id)
    .gte('started_at', sevenDaysAgo.toISOString())
    .not('steps', 'is', null)
    .order('started_at', { ascending: true })

  if (error) {
    console.error('Error fetching weekly steps:', error)
    return []
  }

  return data || []
})

// Server actions

export async function addActivity(formData: {
  type: string
  title: string
  duration: number
  calories: number
  distance?: number
  steps?: number
  intensity: 'low' | 'moderate' | 'high' | 'very_high'
  notes?: string
}) {
  const supabase = await createClient()
  
  const { data: { user } } = await supabase.auth.getUser()
  
  if (!user) {
    throw new Error('Not authenticated')
  }

  const activityTypeMap: Record<string, 'running' | 'cycling' | 'swimming' | 'walking' | 'gym' | 'yoga' | 'sports' | 'other'> = {
    'Running': 'running',
    'Cycling': 'cycling',
    'Swimming': 'swimming',
    'Walking': 'walking',
    'Gym': 'gym',
    'Yoga': 'yoga',
    'Sports': 'sports',
    'Other': 'other'
  }

  const { error } = await supabase
    .from('activities')
    .insert({
      user_id: user.id,
      activity_type: activityTypeMap[formData.type] || 'other',
      title: formData.title,
      duration_minutes: formData.duration,
      calories_burned: formData.calories,
      distance_km: formData.distance || null,
      steps: formData.steps || null,
      intensity: formData.intensity,
      notes: formData.notes || null,
      started_at: new Date().toISOString()
    })

  if (error) {
    console.error('Error adding activity:', error)
    throw new Error('Failed to add activity')
  }

  // Auto-update goals: Calculate today's totals
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  
  const { data: todayActivities } = await supabase
    .from('activities')
    .select('steps, duration_minutes, calories_burned')
    .eq('user_id', user.id)
    .gte('started_at', today.toISOString())
  
  if (todayActivities) {
    // Update step goals if steps were logged
    const totalSteps = todayActivities.reduce((sum, a) => sum + (a.steps || 0), 0)
    if (totalSteps > 0) {
      await updateStepGoals(totalSteps)
    }
    
    // Update exercise goals with duration and calories
    const totalMinutes = todayActivities.reduce((sum, a) => sum + (a.duration_minutes || 0), 0)
    const totalCalories = todayActivities.reduce((sum, a) => sum + (a.calories_burned || 0), 0)
    
    await updateExerciseGoals({
      minutesToday: totalMinutes,
      caloriesBurned: totalCalories
    })
  }

  revalidatePath('/activity')
  return { success: true }
}
