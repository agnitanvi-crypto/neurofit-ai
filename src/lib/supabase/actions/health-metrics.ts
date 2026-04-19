'use server'

import { createClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'
import { cache } from 'react'
import { updateWeightGoals } from '@/lib/goals/auto-update'

export interface HealthMetric {
  id: string
  user_id: string
  metric_type: 'blood_pressure' | 'heart_rate' | 'blood_glucose' | 'weight' | 'temperature' | 'oxygen_saturation' | 'cholesterol'
  value: number
  value_secondary: number | null
  unit: string
  notes: string | null
  recorded_at: string
  created_at: string
}

// Query functions
export const getHealthMetrics = cache(async (limit = 30): Promise<HealthMetric[]> => {
  const supabase = await createClient()
  
  const { data: { user } } = await supabase.auth.getUser()
  
  if (!user) return []

  const { data, error } = await supabase
    .from('health_metrics')
    .select('*')
    .eq('user_id', user.id)
    .order('recorded_at', { ascending: false })
    .limit(limit)

  if (error) {
    console.error('Error fetching health metrics:', error)
    return []
  }

  return data || []
})

export const getLatestHealthMetrics = cache(async () => {
  const supabase = await createClient()
  
  const { data: { user } } = await supabase.auth.getUser()
  
  if (!user) return null

  // Get latest of each type
  const metricTypes = ['blood_pressure', 'heart_rate', 'blood_glucose', 'weight', 'temperature', 'oxygen_saturation', 'cholesterol']
  
  const metrics: Record<string, HealthMetric | null> = {}
  
  for (const type of metricTypes) {
    const { data } = await supabase
      .from('health_metrics')
      .select('*')
      .eq('user_id', user.id)
      .eq('metric_type', type)
      .order('recorded_at', { ascending: false })
      .limit(1)
      .single()
    
    metrics[type] = data || null
  }

  return metrics
})

// Server actions

export async function addHealthMetric(formData: {
  weight: number
  heartRate: number
  systolic: number
  diastolic: number
  sugar: number
}) {
  const supabase = await createClient()
  
  const { data: { user } } = await supabase.auth.getUser()
  
  if (!user) {
    throw new Error('Not authenticated')
  }

  const now = new Date().toISOString()

  // Insert multiple records for different metric types
  const records = [
    {
      user_id: user.id,
      metric_type: 'weight' as const,
      value: formData.weight,
      unit: 'kg',
      recorded_at: now
    },
    {
      user_id: user.id,
      metric_type: 'heart_rate' as const,
      value: formData.heartRate,
      unit: 'bpm',
      recorded_at: now
    },
    {
      user_id: user.id,
      metric_type: 'blood_pressure' as const,
      value: formData.systolic,
      value_secondary: formData.diastolic,
      unit: 'mmHg',
      recorded_at: now
    },
    {
      user_id: user.id,
      metric_type: 'blood_glucose' as const,
      value: formData.sugar,
      unit: 'mg/dL',
      recorded_at: now
    }
  ]

  const { error } = await supabase
    .from('health_metrics')
    .insert(records)

  if (error) {
    console.error('Error adding health metrics:', error)
    throw new Error('Failed to add health metrics')
  }

  // Auto-update weight goals
  await updateWeightGoals(formData.weight)

  revalidatePath('/health-metrics')
  return { success: true }
}
