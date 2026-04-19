'use server'

import { createClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'
import { cache } from 'react'

export interface AIInsight {
  id: string
  user_id: string
  insight_type: 'health_score' | 'risk_assessment' | 'recommendation' | 'achievement' | 'alert'
  title: string
  content: string
  score: number | null
  priority: 'low' | 'medium' | 'high' | 'urgent' | null
  metadata: any
  is_read: boolean
  generated_at: string
  created_at: string
}

// Query functions
export const getAIInsights = cache(async (limit = 10): Promise<AIInsight[]> => {
  const supabase = await createClient()
  
  const { data: { user } } = await supabase.auth.getUser()
  
  if (!user) return []

  const { data, error } = await supabase
    .from('ai_insights')
    .select('*')
    .eq('user_id', user.id)
    .order('generated_at', { ascending: false })
    .limit(limit)

  if (error) {
    console.error('Error fetching AI insights:', error)
    return []
  }

  return data || []
})

// Server actions
export async function markInsightAsRead(id: string) {
  const supabase = await createClient()
  
  const { data: { user } } = await supabase.auth.getUser()
  
  if (!user) throw new Error('Not authenticated')

  const { error } = await supabase
    .from('ai_insights')
    .update({ is_read: true })
    .eq('id', id)
    .eq('user_id', user.id)

  if (error) throw error

  revalidatePath('/ai-insights')
}
