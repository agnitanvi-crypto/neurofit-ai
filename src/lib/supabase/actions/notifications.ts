'use server'

import { createClient, createAdminClient } from '@/lib/supabase/server'
import { cache } from 'react'

export type NotificationType = 'info' | 'success' | 'warning' | 'error'

export interface Notification {
  id: string
  user_id: string
  title: string
  message: string
  type: NotificationType
  read: boolean
  action_url?: string
  created_at: string
  read_at?: string
}

// Get all notifications for current user
export const getNotifications = cache(async (limit = 50) => {
  try {
    const supabase = await createClient()
    
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return []
    
    const { data, error } = await supabase
      .from('notifications')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .limit(limit)
    
    if (error) throw error
    
    return data as Notification[]
  } catch (error) {
    console.error('Error fetching notifications:', error)
    return []
  }
})

// Get unread notifications count
export const getUnreadCount = cache(async () => {
  try {
    const supabase = await createClient()
    
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return 0
    
    const { count, error } = await supabase
      .from('notifications')
      .select('*', { count: 'exact', head: true })
      .eq('user_id', user.id)
      .eq('read', false)
    
    if (error) throw error
    
    return count || 0
  } catch (error) {
    console.error('Error fetching unread count:', error)
    return 0
  }
})

// Mark notification as read
export async function markNotificationRead(notificationId: string) {
  try {
    const supabase = await createClient()
    
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) throw new Error('Not authenticated')
    
    const { error } = await supabase
      .from('notifications')
      .update({ 
        read: true,
        read_at: new Date().toISOString()
      })
      .eq('id', notificationId)
      .eq('user_id', user.id)
    
    if (error) throw error
    
    return { success: true }
  } catch (error) {
    console.error('Error marking notification as read:', error)
    throw new Error('Failed to mark notification as read')
  }
}

// Mark all notifications as read
export async function markAllNotificationsRead() {
  try {
    const supabase = await createClient()
    
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) throw new Error('Not authenticated')
    
    const { error } = await supabase
      .from('notifications')
      .update({ 
        read: true,
        read_at: new Date().toISOString()
      })
      .eq('user_id', user.id)
      .eq('read', false)
    
    if (error) throw error
    
    return { success: true }
  } catch (error) {
    console.error('Error marking all notifications as read:', error)
    throw new Error('Failed to mark all notifications as read')
  }
}

// Delete a notification
export async function deleteNotification(notificationId: string) {
  try {
    const supabase = await createClient()
    
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) throw new Error('Not authenticated')
    
    const { error } = await supabase
      .from('notifications')
      .delete()
      .eq('id', notificationId)
      .eq('user_id', user.id)
    
    if (error) throw error
    
    return { success: true }
  } catch (error) {
    console.error('Error deleting notification:', error)
    throw new Error('Failed to delete notification')
  }
}

// Create a notification (admin only - requires service role)
export async function createNotification(
  userId: string,
  title: string,
  message: string,
  type: NotificationType = 'info',
  actionUrl?: string
) {
  try {
    const supabaseAdmin = createAdminClient()
    
    const { data, error } = await supabaseAdmin
      .from('notifications')
      .insert({
        user_id: userId,
        title,
        message,
        type,
        action_url: actionUrl,
      })
      .select()
      .single()
    
    if (error) throw error
    
    return { success: true, notification: data as Notification }
  } catch (error) {
    console.error('Error creating notification:', error)
    throw new Error('Failed to create notification')
  }
}

// Cleanup old notifications (call this from a cron job or scheduled task)
export async function cleanupOldNotifications() {
  try {
    const supabaseAdmin = createAdminClient()
    
    const sixtyDaysAgo = new Date()
    sixtyDaysAgo.setDate(sixtyDaysAgo.getDate() - 60)
    
    const { error } = await supabaseAdmin
      .from('notifications')
      .delete()
      .lt('created_at', sixtyDaysAgo.toISOString())
    
    if (error) throw error
    
    return { success: true }
  } catch (error) {
    console.error('Error cleaning up old notifications:', error)
    throw new Error('Failed to cleanup old notifications')
  }
}
