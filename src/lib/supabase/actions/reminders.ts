'use server'

import { createClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'
import { cache } from 'react'

export type ReminderType = 'workout' | 'medication' | 'checkup' | 'nutrition' | 'sleep' | 'hydration'

export interface ReminderSetting {
  id: string
  user_id: string
  reminder_type: ReminderType
  enabled: boolean
  time_of_day: string // HH:MM:SS format
  days_of_week: number[] // [1-7] Monday-Sunday
  custom_message: string | null
  created_at: string
  updated_at: string
}

export interface ScheduledReminder {
  id: string
  user_id: string
  reminder_setting_id: string | null
  reminder_type: ReminderType
  scheduled_for: string
  sent: boolean
  sent_at: string | null
  notification_id: string | null
  created_at: string
}

// Query functions
export const getReminderSettings = cache(async (): Promise<ReminderSetting[]> => {
  const supabase = await createClient()
  
  const { data: { user } } = await supabase.auth.getUser()
  
  if (!user) return []

  const { data, error } = await supabase
    .from('user_reminder_settings')
    .select('*')
    .eq('user_id', user.id)
    .order('reminder_type', { ascending: true })

  if (error) {
    console.error('Error fetching reminder settings:', error)
    return []
  }

  return data || []
})

export const getReminderSetting = cache(async (reminderType: ReminderType): Promise<ReminderSetting | null> => {
  const supabase = await createClient()
  
  const { data: { user } } = await supabase.auth.getUser()
  
  if (!user) return null

  const { data, error } = await supabase
    .from('user_reminder_settings')
    .select('*')
    .eq('user_id', user.id)
    .eq('reminder_type', reminderType)
    .single()

  if (error) {
    if (error.code === 'PGRST116') {
      // No rows returned - setting doesn't exist yet
      return null
    }
    console.error('Error fetching reminder setting:', error)
    return null
  }

  return data
})

// Server actions
export async function createReminderSetting(data: {
  reminderType: ReminderType
  enabled: boolean
  timeOfDay: string // "HH:MM" format
  daysOfWeek: number[] // [1-7]
  customMessage?: string
}) {
  const supabase = await createClient()
  
  const { data: { user } } = await supabase.auth.getUser()
  
  if (!user) {
    throw new Error('Not authenticated')
  }

  // Convert HH:MM to HH:MM:SS
  const timeOfDay = data.timeOfDay.includes(':') ? `${data.timeOfDay}:00` : data.timeOfDay;

  const { error } = await supabase
    .from('user_reminder_settings')
    .insert({
      user_id: user.id,
      reminder_type: data.reminderType,
      enabled: data.enabled,
      time_of_day: timeOfDay,
      days_of_week: data.daysOfWeek,
      custom_message: data.customMessage || null
    })

  if (error) {
    console.error('Error creating reminder setting:', error)
    throw new Error('Failed to create reminder setting')
  }

  revalidatePath('/settings')
  return { success: true }
}

export async function updateReminderSetting(
  reminderType: ReminderType,
  data: {
    enabled?: boolean
    timeOfDay?: string // "HH:MM" format
    daysOfWeek?: number[]
    customMessage?: string
  }
) {
  const supabase = await createClient()
  
  const { data: { user } } = await supabase.auth.getUser()
  
  if (!user) {
    throw new Error('Not authenticated')
  }

  const updateData: any = {}
  
  if (data.enabled !== undefined) updateData.enabled = data.enabled
  if (data.timeOfDay) updateData.time_of_day = `${data.timeOfDay}:00`
  if (data.daysOfWeek) updateData.days_of_week = data.daysOfWeek
  if (data.customMessage !== undefined) updateData.custom_message = data.customMessage || null

  const { error } = await supabase
    .from('user_reminder_settings')
    .update(updateData)
   .eq('user_id', user.id)
    .eq('reminder_type', reminderType)

  if (error) {
    console.error('Error updating reminder setting:', error)
    throw new Error('Failed to update reminder setting')
  }

  revalidatePath('/settings')
  return { success: true }
}

export async function deleteReminderSetting(reminderType: ReminderType) {
  const supabase = await createClient()
  
  const { data: { user } } = await supabase.auth.getUser()
  
  if (!user) {
    throw new Error('Not authenticated')
  }

  const { error } = await supabase
    .from('user_reminder_settings')
    .delete()
    .eq('user_id', user.id)
    .eq('reminder_type', reminderType)

  if (error) {
    console.error('Error deleting reminder setting:', error)
    throw new Error('Failed to delete reminder setting')
  }

  revalidatePath('/settings')
  return { success: true }
}

export async function toggleReminderEnabled(reminderType: ReminderType, enabled: boolean) {
  return updateReminderSetting(reminderType, { enabled })
}

// ========== Scheduled Reminders Functions ==========

export const getScheduledReminders = cache(async (limit = 50): Promise<ScheduledReminder[]> => {
  const supabase = await createClient()
  
  const { data: { user } } = await supabase.auth.getUser()
  
  if (!user) return []

  const { data, error } = await supabase
    .from('scheduled_reminders')
    .select('*')
    .eq('user_id', user.id)
    .order('scheduled_for', { ascending: true })
    .limit(limit)

  if (error) {
    console.error('Error fetching scheduled reminders:', error)
    return []
  }

  return data || []
})

export const getUpcomingReminders = cache(async (hours = 24): Promise<ScheduledReminder[]> => {
  const supabase = await createClient()
  
  const { data: { user } } = await supabase.auth.getUser()
  
  if (!user) return []

  const now = new Date()
  const futureTime = new Date(now.getTime() + hours * 60 * 60 * 1000)

  const { data, error } = await supabase
    .from('scheduled_reminders')
    .select('*')
    .eq('user_id', user.id)
    .eq('sent', false)
    .gte('scheduled_for', now.toISOString())
    .lte('scheduled_for', futureTime.toISOString())
    .order('scheduled_for', { ascending: true })

  if (error) {
    console.error('Error fetching upcoming reminders:', error)
    return []
  }

  return data || []
})

export const getPendingReminders = cache(async (): Promise<ScheduledReminder[]> => {
  const supabase = await createClient()
  
  const { data: { user } } = await supabase.auth.getUser()
  
  if (!user) return []

  const now = new Date()

  const { data, error } = await supabase
    .from('scheduled_reminders')
    .select('*')
    .eq('user_id', user.id)
    .eq('sent', false)
    .lte('scheduled_for', now.toISOString())
    .order('scheduled_for', { ascending: true })

  if (error) {
    console.error('Error fetching pending reminders:', error)
    return []
  }

  return data || []
})

export async function markReminderSent(id: string, notificationId?: string) {
  const supabase = await createClient()
  
  const { data: { user } } = await supabase.auth.getUser()
  
  if (!user) {
    throw new Error('Not authenticated')
  }

  const { error } = await supabase
    .from('scheduled_reminders')
    .update({
      sent: true,
      sent_at: new Date().toISOString(),
      notification_id: notificationId || null
    })
    .eq('id', id)
    .eq('user_id', user.id) // Ensure user can only update their own reminders

  if (error) {
    console.error('Error marking reminder as sent:', error)
    throw error
  }

  revalidatePath('/settings/reminders')
}

export async function deleteScheduledReminder(id: string) {
  const supabase = await createClient()
  
  const { data: { user } } = await supabase.auth.getUser()
  
  if (!user) {
    throw new Error('Not authenticated')
  }

  const { error } = await supabase
    .from('scheduled_reminders')
    .delete()
    .eq('id', id)
    .eq('user_id', user.id)

  if (error) {
    console.error('Error deleting scheduled reminder:', error)
    throw error
  }

  revalidatePath('/settings/reminders')
}
