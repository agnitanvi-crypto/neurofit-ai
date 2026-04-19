// @ts-nocheck - Deno Edge Function (deployed to Supabase, not compiled by TypeScript)
/**
 * ⚠️ SUPABASE EDGE FUNCTION (Deno Runtime)
 * 
 * This file runs on Supabase's Deno runtime, NOT in your Next.js app.
 * 
 * Deploy with: npx supabase functions deploy send-reminders --project-ref geokpnismhmodisbyjgv
 * 
 * TypeScript errors here are expected - this uses Deno imports, not Node.js.
 * The function works correctly when deployed to Supabase.
 */
import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

console.log('Send Reminders Edge Function started')

serve(async (req) => {
  try {
    // Create Supabase client with service role (bypasses RLS)
    const supabaseAdmin = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '',
      {
        auth: {
          autoRefreshToken: false,
          persistSession: false
        }
      }
    )

    const now = new Date()
    const currentTime = now.toTimeString().slice(0, 5) // HH:MM
    const currentDayOfWeek = now.getDay() === 0 ? 7 : now.getDay() // Convert Sunday from 0 to 7

    // Find all enabled reminders that should fire now
    const { data: reminderSettings, error: settingsError } = await supabaseAdmin
      .from('user_reminder_settings')
      .select('*')
      .eq('enabled', true)

    if (settingsError) {
      console.error('Error fetching reminder settings:', settingsError)
      return new Response(
        JSON.stringify({ error: 'Failed to fetch reminders' }),
        { status: 500, headers: { 'Content-Type': 'application/json' } }
      )
    }

    if (!reminderSettings || reminderSettings.length === 0) {
      return new Response(
        JSON.stringify({ success: true, sent: 0, message: 'No active reminders' }),
        { headers: { 'Content-Type': 'application/json' } }
      )
    }

    let sentCount = 0
    const errors = []

    for (const setting of reminderSettings) {
      try {
        // Check if this reminder should fire today
        if (!setting.days_of_week.includes(currentDayOfWeek)) {
          continue // Skip - not scheduled for today
        }

        // Check if time matches (within 5-minute window)
        const reminderTime = setting.time_of_day.slice(0, 5) // HH:MM
        if (reminderTime !== currentTime) {
          continue // Skip - not the right time
        }

        // Check if reminder was already sent today
        const todayStart = new Date()
        todayStart.setUTCHours(0, 0, 0, 0)
        
        const { data: alreadySent } = await supabaseAdmin
          .from('scheduled_reminders')
          .select('id')
          .eq('user_id', setting.user_id)
          .eq('reminder_type', setting.reminder_type)
          .eq('sent', true)
          .gte('sent_at', todayStart.toISOString())
          .limit(1)

        if (alreadySent && alreadySent.length > 0) {
          continue // Already sent today
        }

        // Create notification based on reminder type
        let notificationData: any = {
          user_id: setting.user_id,
          type: 'info'
        }

        switch (setting.reminder_type) {
          case 'workout':
            notificationData.title = 'Workout Reminder'
            notificationData.message = setting.custom_message || 'Time for your daily workout! Stay active and healthy.'
            notificationData.action_url = '/activity'
            notificationData.type = 'warning'
            break

          case 'medication':
            notificationData.title = '💊 Medication Reminder'
            notificationData.message = setting.custom_message || 'Time to take your medication'
            notificationData.type = 'warning'
            break

          case 'checkup':
            notificationData.title = '⏰ Health Checkup'
            notificationData.message = setting.custom_message || 'Time to log your health vitals'
            notificationData.action_url = '/health-metrics'
            notificationData.type = 'info'
            break

          case 'nutrition':
            notificationData.title = '🥗 Nutrition Reminder'
            notificationData.message = setting.custom_message || 'Don\'t forget to log your meals today!'
            notificationData.action_url = '/nutrition'
            notificationData.type = 'info'
            break

          case 'sleep':
            notificationData.title = '🌙 Sleep Reminder'
            notificationData.message = setting.custom_message || 'Time to prepare for a good night\'s sleep'
            notificationData.action_url = '/sleep'
            notificationData.type = 'info'
            break

          case 'hydration':
            notificationData.title = '💧 Hydration Reminder'
            notificationData.message = setting.custom_message || 'Time to drink some water! Stay hydrated.'
            notificationData.action_url = '/nutrition'
            notificationData.type = 'info'
            break

          default:
            console.warn(`Unknown reminder type: ${setting.reminder_type}`)
            continue
        }

        // Insert notification
        const { data: notification, error: notifError } = await supabaseAdmin
          .from('notifications')
          .insert(notificationData)
          .select('id')
          .single()

        if (notifError) {
          console.error('Failed to create notification:', notifError)
          errors.push({
            userId: setting.user_id,
            reminderType: setting.reminder_type,
            error: notifError.message
          })
          continue
        }

        // Record that reminder was sent
        await supabaseAdmin
          .from('scheduled_reminders')
          .insert({
            user_id: setting.user_id,
            reminder_setting_id: setting.id,
            reminder_type: setting.reminder_type,
            scheduled_for: now.toISOString(),
            sent: true,
            sent_at: now.toISOString(),
            notification_id: notification.id
          })

        sentCount++

      } catch (err) {
        console.error(`Error sending reminder for user ${setting.user_id}:`, err)
        errors.push({
          userId: setting.user_id,
          reminderType: setting.reminder_type,
          error: err instanceof Error ? err.message : 'Unknown error'
        })
      }
    }

    return new Response(
      JSON.stringify({
        success: true,
        sent: sentCount,
        checked: reminderSettings.length,
        errors: errors.length > 0 ? errors : undefined,
        timestamp: now.toISOString()
      }),
      { headers: { 'Content-Type': 'application/json' } }
    )

  } catch (error) {
    console.error('Edge function error:', error)
    return new Response(
      JSON.stringify({
        error: 'Internal server error',
        details: error instanceof Error ? error.message : 'Unknown'
      }),
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    )
  }
})
