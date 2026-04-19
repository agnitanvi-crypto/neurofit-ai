'use server'

import { createClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'
import { cache } from 'react'

export type RiskType = 'hypertension' | 'diabetes' | 'cardiovascular' | 'sleep_disorder' | 'obesity'
export type RiskLevel = 'low' | 'moderate' | 'high' | 'critical'

export interface HealthRiskAssessment {
  id: string
  user_id: string
  risk_type: RiskType
  risk_level: RiskLevel
  risk_score: number // 0.0 to 1.0
  factors: string[]
  recommendations: string[]
  confidence: number | null // 0.0 to 1.0
  assessed_at: string
  created_at: string
}

// Query functions
export const getRiskAssessments = cache(async (limit = 30): Promise<HealthRiskAssessment[]> => {
  const supabase = await createClient()
  
  const { data: { user } } = await supabase.auth.getUser()
  
  if (!user) return []

  const { data, error } = await supabase
    .from('health_risk_assessments')
    .select('*')
    .eq('user_id', user.id)
    .order('assessed_at', { ascending: false })
    .limit(limit)

  if (error) {
    console.error('Error fetching risk assessments:', error)
    return []
  }

  return data || []
})

export const getLatestRiskAssessment = cache(async (riskType: RiskType): Promise<HealthRiskAssessment | null> => {
  const supabase = await createClient()
  
  const { data: { user } } = await supabase.auth.getUser()
  
  if (!user) return null

  const { data, error } = await supabase
    .from('health_risk_assessments')
    .select('*')
    .eq('user_id', user.id)
    .eq('risk_type', riskType)
    .order('assessed_at', { ascending: false })
    .limit(1)
    .single()

  if (error) {
    if (error.code === 'PGRST116') {
      // No rows returned
      return null
    }
    console.error('Error fetching latest risk assessment:', error)
    return null
  }

  return data
})

export const getAllLatestRiskAssessments = cache(async (): Promise<Record<RiskType, HealthRiskAssessment | null>> => {
  const supabase = await createClient()
  
  const { data: { user } } = await supabase.auth.getUser()
  
  if (!user) {
    return {
      hypertension: null,
      diabetes: null,
      cardiovascular: null,
      sleep_disorder: null,
      obesity: null
    }
  }

  const riskTypes: RiskType[] = ['hypertension', 'diabetes', 'cardiovascular', 'sleep_disorder', 'obesity']
  const result: Record<RiskType, HealthRiskAssessment | null> = {
    hypertension: null,
    diabetes: null,
    cardiovascular: null,
    sleep_disorder: null,
    obesity: null
  }

  for (const riskType of riskTypes) {
    const assessment = await getLatestRiskAssessment(riskType)
    result[riskType] = assessment
  }

  return result
})

// Server actions
export async function addRiskAssessment(data: {
  riskType: RiskType
  riskLevel: RiskLevel
  riskScore: number
  factors: string[]
  recommendations: string[]
  confidence?: number
}) {
  const supabase = await createClient()
  
  const { data: { user } } = await supabase.auth.getUser()
  
  if (!user) {
    throw new Error('Not authenticated')
  }

  // Validate risk_score and confidence are between 0 and 1
  if (data.riskScore < 0 || data.riskScore > 1) {
    throw new Error('Risk score must be between 0.0 and 1.0')
  }

  if (data.confidence !== undefined && (data.confidence < 0 || data.confidence > 1)) {
    throw new Error('Confidence must be between 0.0 and 1.0')
  }

  const { data: result, error } = await supabase
    .from('health_risk_assessments')
    .insert({
      user_id: user.id,
      risk_type: data.riskType,
      risk_level: data.riskLevel,
      risk_score: data.riskScore,
      factors: data.factors,
      recommendations: data.recommendations,
      confidence: data.confidence || null,
      assessed_at: new Date().toISOString()
    })
    .select()
    .single()

  if (error) {
    console.error('Error adding risk assessment:', error)
    throw error
  }

  revalidatePath('/dashboard')
  revalidatePath('/ai-insights')
  
  return result
}

export async function deleteRiskAssessment(id: string) {
  const supabase = await createClient()
  
  const { data: { user } } = await supabase.auth.getUser()
  
  if (!user) {
    throw new Error('Not authenticated')
  }

  const { error } = await supabase
    .from('health_risk_assessments')
    .delete()
    .eq('id', id)
    .eq('user_id', user.id) // Ensure user can only delete their own assessments

  if (error) {
    console.error('Error deleting risk assessment:', error)
    throw error
  }

  revalidatePath('/dashboard')
  revalidatePath('/ai-insights')
}
