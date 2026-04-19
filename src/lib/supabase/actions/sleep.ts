'use server'

import { createClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'
import { cache } from 'react'
import { updateSleepGoals } from '@/lib/goals/auto-update'

export interface Sleep {
  id: string
  user_id: string
  sleep_start: string
  sleep_end: string
  duration_hours: number
  quality_score: number | null
  deep_sleep_hours: number | null
  rem_sleep_hours: number | null
  light_sleep_hours: number | null
  awake_time_hours: number | null
  notes: string | null
  created_at: string
}

// Query functions
export const getSleep = cache(async (limit = 30): Promise<Sleep[]> => {
  const supabase = await createClient()
  
  const { data: { user } } = await supabase.auth.getUser()
  
  if (!user) return []

  const { data, error } = await supabase
    .from('sleep')
    .select('*')
    .eq('user_id', user.id)
    .order('sleep_start', { ascending: false })
    .limit(limit)

  if (error) {
    console.error('Error fetching sleep:', error)
    return []
  }

  return data || []
})

// Server actions

export async function addSleep(formData: {
  sleepStart: string
  sleepEnd: string
  quality: number
  deepSleep?: number
  remSleep?: number
  lightSleep?: number
  awakeTime?: number
  notes?: string
}) {
  const supabase = await createClient()
  
  const { data: { user } } = await supabase.auth.getUser()
  
  if (!user) {
    throw new Error('Not authenticated')
  }

  // Calculate duration in hours
  const start = new Date(formData.sleepStart)
  const end = new Date(formData.sleepEnd)
  const durationHours = (end.getTime() - start.getTime()) / (1000 * 60 * 60)

  const { error } = await supabase
    .from('sleep')
    .insert({
      user_id: user.id,
      sleep_start: start.toISOString(),
      sleep_end: end.toISOString(),
      duration_hours: durationHours,
      quality_score: formData.quality,
      deep_sleep_hours: formData.deepSleep || null,
      rem_sleep_hours: formData.remSleep || null,
      light_sleep_hours: formData.lightSleep || null,
      awake_time_hours: formData.awakeTime || null,
      notes: formData.notes || null
    })

  if (error) {
    console.error('Error adding sleep:', error)
    throw new Error('Failed to add sleep')
  }

  // Auto-update sleep goals
  await updateSleepGoals(durationHours)

  revalidatePath('/sleep')
  return { success: true }
}
