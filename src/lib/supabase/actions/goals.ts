'use server'

import { createClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'
import { cache } from 'react'

export interface Goal {
  id: string
  user_id: string
  goal_type: 'weight_loss' | 'weight_gain' | 'exercise' | 'nutrition' | 'sleep' | 'hydration' | 'custom'
  title: string
  description: string | null
  target_value: number
  current_value: number
  unit: string
  start_date: string
  target_date: string
  status: 'active' | 'completed' | 'paused' | 'cancelled'
  created_at: string
  updated_at: string
}

// Query functions
export const getGoals = cache(async (): Promise<Goal[]> => {
  const supabase = await createClient()
  
  const { data: { user } } = await supabase.auth.getUser()
  
  if (!user) return []

  const { data, error } = await supabase
    .from('goals')
    .select('*')
    .eq('user_id', user.id)
    .in('status', ['active', 'paused'])
    .order('created_at', { ascending: false })

  if (error) {
    console.error('Error fetching goals:', error)
    return []
  }

  return data || []
})

// Server actions
export async function addGoal(formData: {
  type: string
  title: string
  description?: string
  targetValue: number
  currentValue: number
  unit: string
  targetDate: string
}) {
  const supabase = await createClient()
  
  const { data: { user } } = await supabase.auth.getUser()
  
  if (!user) {
    throw new Error('Not authenticated')
  }

  const goalTypeMap: Record<string, 'weight_loss' | 'weight_gain' | 'exercise' | 'nutrition' | 'sleep' | 'hydration' | 'custom'> = {
    'Weight Loss': 'weight_loss',
    'Weight Gain': 'weight_gain',
    'Exercise': 'exercise',
    'Nutrition': 'nutrition',
    'Sleep': 'sleep',
    'Hydration': 'hydration',
    'Custom': 'custom'
  }

  const { error } = await supabase
    .from('goals')
    .insert({
      user_id: user.id,
      goal_type: goalTypeMap[formData.type] || 'custom',
      title: formData.title,
      description: formData.description || null,
      target_value: formData.targetValue,
      current_value: formData.currentValue,
      unit: formData.unit,
      start_date: new Date().toISOString(),
      target_date: formData.targetDate,
      status: 'active'
    })

  if (error) {
    console.error('Error adding goal:', error)
    throw new Error('Failed to add goal')
  }

  revalidatePath('/goals')
  return { success: true }
}

export async function updateGoalProgress(goalId: string, newValue: number) {
  const supabase = await createClient()
  
  const { data: { user } } = await supabase.auth.getUser()
  
  if (!user) {
    throw new Error('Not authenticated')
  }

  const { error } = await supabase
    .from('goals')
    .update({ current_value: newValue })
    .eq('id', goalId)
    .eq('user_id', user.id)

  if (error) {
    console.error('Error updating goal:', error)
    throw new Error('Failed to update goal')
  }

  revalidatePath('/goals')
  return { success: true }
}

export async function updateGoalTarget(goalId: string, newTargetValue: number) {
  const supabase = await createClient()
  
  const { data: { user } } = await supabase.auth.getUser()
  
  if (!user) {
    throw new Error('Not authenticated')
  }

  const { error } = await supabase
    .from('goals')
    .update({ target_value: newTargetValue })
    .eq('id', goalId)
    .eq('user_id', user.id)

  if (error) {
    console.error('Error updating goal target:', error)
    throw new Error('Failed to update goal target')
  }

  revalidatePath('/goals')
  return { success: true }
}
