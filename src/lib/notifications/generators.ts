/**
 * Notification Generator Helpers
 * 
 * These helper functions make it easy to generate notifications
 * from anywhere in the application based on user activities and events.
 */

import { createNotification } from '../supabase/actions/notifications';
import type { NotificationType } from '../supabase/actions/notifications';

// ===================================================================
// 1. GOAL-RELATED NOTIFICATIONS
// ===================================================================

/**
 * Notify user when they achieve a health goal
 * @example
 * await notifyGoalAchievement(user.id, 'Daily Steps', '10,000 steps');
 */
export async function notifyGoalAchievement(
  userId: string,
  goalName: string,
  achievement: string
) {
  return createNotification(
    userId,
    `🎯 Goal Achieved: ${goalName}!`,
    `Congratulations! You've reached your ${goalName} goal of ${achievement}`,
    'success',
    '/goals' // Navigate to goals page
  );
}

/**
 * Notify user when they're making progress towards a goal
 * @example
 * await notifyGoalProgress(user.id, 'Weekly Exercise', 80, 'Keep it up!');
 */
export async function notifyGoalProgress(
  userId: string,
  goalName: string,
  percentage: number,
  encouragement?: string
) {
  const message = encouragement 
    ? `You're ${percentage}% towards your ${goalName} goal. ${encouragement}`
    : `You're ${percentage}% towards your ${goalName} goal.`;

  return createNotification(
    userId,
    `🚀 Almost There!`,
    message,
    'info',
    '/goals'
  );
}

/**
 * Notify user about a streak milestone
 * @example
 * await notifyStreak(user.id, 7, 'meditation');
 */
export async function notifyStreak(
  userId: string,
  days: number,
  activity: string
) {
  return createNotification(
    userId,
    `🔥 ${days}-Day Streak!`,
    `Amazing! You've maintained your ${activity} streak for ${days} days. Keep up the great work!`,
    'success',
    '/activity'
  );
}

// ===================================================================
// 2. AI INSIGHTS NOTIFICATIONS
// ===================================================================

/**
 * Notify user about new AI-generated health insights
 * @example
 * await notifyAIInsight(
 *   user.id, 
 *   'Pattern Detected', 
 *   'Your sleep quality improves on days you exercise'
 * );
 */
export async function notifyAIInsight(
  userId: string,
  insightTitle: string,
  insightMessage: string
) {
  return createNotification(
    userId,
    `💡 AI Insight: ${insightTitle}`,
    insightMessage,
    'info',
    '/ai-insights'
  );
}

/**
 * Notify user about weekly health summary
 * @example
 * await notifyWeeklySummary(user.id, 'Your health metrics show positive trends this week');
 */
export async function notifyWeeklySummary(
  userId: string,
  summary: string
) {
  return createNotification(
    userId,
    '📊 Weekly Health Summary',
    summary,
    'info',
    '/ai-insights'
  );
}

// ===================================================================
// 3. HEALTH REMINDERS
// ===================================================================

/**
 * Send a health metric logging reminder
 * @example
 * await notifyHealthReminder(user.id, 'Blood Pressure', 'Time to log your blood pressure');
 */
export async function notifyHealthReminder(
  userId: string,
  metricName: string,
  message: string,
  actionUrl?: string
) {
  return createNotification(
    userId,
    `⏰ Reminder: ${metricName}`,
    message,
    'warning',
    actionUrl || '/health-metrics'
  );
}

/**
 * Send a medication reminder
 * @example
 * await notifyMedicationReminder(user.id, 'Evening Supplements');
 */
export async function notifyMedicationReminder(
  userId: string,
  medicationName: string
) {
  return createNotification(
    userId,
    `💊 Medication Reminder`,
    `Time to take your ${medicationName}`,
    'warning',
    '/health-metrics'
  );
}

/**
 * Send a general health reminder
 * @example
 * await notifyGeneralReminder(user.id, 'Don't forget to log your meals today');
 */
export async function notifyGeneralReminder(
  userId: string,
  message: string,
  actionUrl?: string
) {
  return createNotification(
    userId,
    '📝 Health Reminder',
    message,
    'info',
    actionUrl || '/nutrition'
  );
}

// ===================================================================
// 4. DATA IMPORT/PROCESSING NOTIFICATIONS
// ===================================================================

/**
 * Notify when data import completes
 * @example
 * await notifyDataImportComplete(user.id, 30, 'activity data');
 */
export async function notifyDataImportComplete(
  userId: string,
  daysImported: number,
  dataType: string
) {
  return createNotification(
    userId,
    '✅ Data Import Complete',
    `Successfully imported ${daysImported} days of ${dataType}`,
    'success'
  );
}

/**
 * Notify when medical record is uploaded/processed
 * @example
 * await notifyMedicalRecordUploaded(user.id, 'Lab Results', 'March 2026');
 */
export async function notifyMedicalRecordUploaded(
  userId: string,
  recordType: string,
  date: string
) {
  return createNotification(
    userId,
    '📄 Medical Record Uploaded',
    `${recordType} from ${date} has been added to your records`,
    'success',
    '/medical-records'
  );
}

/**
 * Notify when sync completes (fitness tracker, wearables)
 * @example
 * await notifySyncComplete(user.id, 'Fitness Tracker');
 */
export async function notifySyncComplete(
  userId: string,
  deviceName: string
) {
  return createNotification(
    userId,
    '🔄 Sync Complete',
    `${deviceName} data has been updated`,
    'success'
  );
}

// ===================================================================
// 5. MILESTONE CELEBRATIONS
// ===================================================================

/**
 * Celebrate user's app usage milestone
 * @example
 * await notifyAppMilestone(user.id, 100, 'days');
 */
export async function notifyAppMilestone(
  userId: string,
  count: number,
  unit: 'days' | 'weeks' | 'months'
) {
  const milestoneMap = {
    days: { emoji: '🎊', message: 'days on NeuroFit AI' },
    weeks: { emoji: '🏆', message: 'weeks of consistent tracking' },
    months: { emoji: '🌟', message: 'months on your health journey' }
  };

  const { emoji, message } = milestoneMap[unit];

  return createNotification(
    userId,
    `${emoji} ${count} ${unit.charAt(0).toUpperCase() + unit.slice(1)} Milestone!`,
    `Congratulations on ${count} ${message}. You're building lasting healthy habits!`,
    'success',
    '/dashboard'
  );
}

/**
 * Celebrate first time completing an action
 * @example
 * await notifyFirstTimeAchievement(user.id, 'logged sleep data');
 */
export async function notifyFirstTimeAchievement(
  userId: string,
  achievement: string
) {
  return createNotification(
    userId,
    '🎉 First Time!',
    `Great job! You've ${achievement} for the first time`,
    'success'
  );
}

/**
 * Celebrate comprehensive health tracking
 * @example
 * await notifyComprehensiveTracking(user.id, 10);
 */
export async function notifyComprehensiveTracking(
  userId: string,
  metricsCount: number
) {
  return createNotification(
    userId,
    '📈 Comprehensive Health Tracking!',
    `Amazing! You're tracking ${metricsCount} different health metrics. This gives you powerful insights.`,
    'success',
    '/health-metrics'
  );
}

// ===================================================================
// 6. SYSTEM ANNOUNCEMENTS (Admin)
// ===================================================================

/**
 * Send system announcement to user
 * Note: This should typically be called by admin functions
 * @example
 * await notifySystemAnnouncement(
 *   user.id, 
 *   'New Feature Available', 
 *   'Check out our new medication tracking feature!'
 * );
 */
export async function notifySystemAnnouncement(
  userId: string,
  title: string,
  message: string,
  type: NotificationType = 'info',
  actionUrl?: string
) {
  return createNotification(
    userId,
    `📱 ${title}`,
    message,
    type,
    actionUrl
  );
}

/**
 * Notify about scheduled maintenance
 * @example
 * await notifyMaintenance(user.id, 'Saturday 2-4 AM UTC');
 */
export async function notifyMaintenance(
  userId: string,
  schedule: string
) {
  return createNotification(
    userId,
    '🔧 Scheduled Maintenance',
    `System maintenance is scheduled for ${schedule}. The app may be temporarily unavailable.`,
    'warning'
  );
}

// ===================================================================
// 7. ERROR/ALERT NOTIFICATIONS
// ===================================================================

/**
 * Notify user of an error that requires attention
 * @example
 * await notifyError(user.id, 'Data Sync Failed', 'Unable to sync with fitness tracker');
 */
export async function notifyError(
  userId: string,
  errorTitle: string,
  errorMessage: string,
  actionUrl?: string
) {
  return createNotification(
    userId,
    `❌ ${errorTitle}`,
    errorMessage,
    'error',
    actionUrl
  );
}

/**
 * Notify about unusual health patterns (warning)
 * @example
 * await notifyHealthConcern(user.id, 'Blood pressure readings have been consistently high');
 */
export async function notifyHealthConcern(
  userId: string,
  concern: string
) {
  return createNotification(
    userId,
    '⚠️ Health Alert',
    `${concern}. Consider consulting with your healthcare provider.`,
    'warning',
    '/health-metrics'
  );
}

// ===================================================================
// 8. BATCH NOTIFICATION HELPERS
// ===================================================================

/**
 * Send multiple notifications at once (for batch operations)
 * @example
 * await sendBatchNotifications(user.id, [
 *   { title: 'Goal 1', message: 'Achieved!', type: 'success' },
 *   { title: 'Goal 2', message: 'Achieved!', type: 'success' }
 * ]);
 */
export async function sendBatchNotifications(
  userId: string,
  notifications: Array<{
    title: string;
    message: string;
    type: NotificationType;
    actionUrl?: string;
  }>
) {
  return Promise.all(
    notifications.map(n => 
      createNotification(userId, n.title, n.message, n.type, n.actionUrl)
    )
  );
}

/**
 * Send a consolidated notification for multiple similar events
 * @example
 * await notifyBatchGoalsAchieved(user.id, ['Daily Steps', 'Calorie Intake', 'Water Consumption']);
 */
export async function notifyBatchGoalsAchieved(
  userId: string,
  goalNames: string[]
) {
  const count = goalNames.length;
  const message = count <= 3
    ? `Congratulations! You achieved: ${goalNames.join(', ')}`
    : `Congratulations! You achieved ${count} goals today: ${goalNames.slice(0, 2).join(', ')}, and ${count - 2} more`;

  return createNotification(
    userId,
    `🎯 ${count} Goals Achieved Today!`,
    message,
    'success',
    '/goals'
  );
}

// ===================================================================
// USAGE EXAMPLES (for reference)
// ===================================================================

/*
// In GoalsPage.tsx or health tracking pages:
import { notifyGoalAchievement, notifyStreak } from '@/lib/notifications/generators';

// When goal is achieved
if (goalCompleted) {
  await notifyGoalAchievement(user.id, 'Daily Steps', '10,000 steps');
}

// When streak milestone hit
if (streakDays === 7) {
  await notifyStreak(user.id, 7, 'meditation');
}

// ----------------------------------------------------------------

// In AI analysis system:
import { notifyAIInsight, notifyWeeklySummary } from '@/lib/notifications/generators';

// When pattern detected
await notifyAIInsight(
  user.id,
  'Sleep & Exercise Pattern',
  'Your sleep quality improves by 23% on days you exercise'
);

// ----------------------------------------------------------------

// In cron job for daily reminders:
import { notifyHealthReminder, notifyMedicationReminder } from '@/lib/notifications/generators';

// Send reminders at scheduled time
await notifyHealthReminder(user.id, 'Blood Pressure', 'Time to log your evening reading');
await notifyMedicationReminder(user.id, 'Evening Supplements');

// ----------------------------------------------------------------

// In data import handlers:
import { notifyDataImportComplete, notifyMedicalRecordUploaded } from '@/lib/notifications/generators';

// After import completes
await notifyDataImportComplete(user.id, 30, 'activity data');
await notifyMedicalRecordUploaded(user.id, 'Lab Results', 'March 2026');

// ----------------------------------------------------------------

// In milestone tracking:
import { notifyAppMilestone, notifyFirstTimeAchievement } from '@/lib/notifications/generators';

// User milestones
await notifyAppMilestone(user.id, 30, 'days');
await notifyFirstTimeAchievement(user.id, 'logged sleep data');
*/
