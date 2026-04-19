// @ts-nocheck - Deno Edge Function (deployed to Supabase, not compiled by TypeScript)
/**
 * ⚠️ SUPABASE EDGE FUNCTION (Deno Runtime)
 * 
 * This file runs on Supabase's Deno runtime, NOT in your Next.js app.
 * 
 * Deploy with: npx supabase functions deploy analyze-health-risks --project-ref geokpnismhmodisbyjgv
 * 
 * TypeScript errors here are expected - this uses Deno imports, not Node.js.
 * The function works correctly when deployed to Supabase.
 */

import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

console.log('Health Risk Analysis Function started')

// Import prediction logic (simplified for Deno environment)
interface HealthData {
  systolicBP?: number;
  diastolicBP?: number;
  heartRate?: number;
  bloodGlucose?: number;
  weight?: number;
  height?: number;
  age?: number;
  sleepHours?: number;
  exerciseMinutes?: number;
  steps?: number;
}

interface RiskAssessment {
  type: 'hypertension' | 'diabetes' | 'cardiovascular' | 'sleep_disorder' | 'obesity';
  riskLevel: 'low' | 'moderate' | 'high' | 'critical';
  riskScore: number;
  factors: string[];
  recommendations: string[];
  confidence: number;
}

// Rule-based health risk assessment
function assessHypertensionRisk(data: HealthData): RiskAssessment | null {
  if (!data.systolicBP && !data.diastolicBP) return null;

  const factors: string[] = [];
  const recommendations: string[] = [];
  let riskScore = 0;

  const systolic = data.systolicBP || 120;
  const diastolic = data.diastolicBP || 80;
  const age = data.age || 30;

  if (systolic >= 180 || diastolic >= 120) {
    riskScore += 0.5;
    factors.push('Hypertensive crisis - systolic ≥180 or diastolic ≥120');
    recommendations.push('⚠️ URGENT: Seek immediate medical attention');
  } else if (systolic >= 140 || diastolic >= 90) {
    riskScore += 0.35;
    factors.push('Stage 2 hypertension - systolic ≥140 or diastolic ≥90');
    recommendations.push('Consult doctor about medication and lifestyle changes');
  } else if (systolic >= 130 || diastolic >= 80) {
    riskScore += 0.2;
    factors.push('Stage 1 hypertension - systolic 130-139 or diastolic 80-89');
    recommendations.push('Adopt heart-healthy lifestyle: diet, exercise, reduce sodium');
  }

  if (age > 65) riskScore += 0.15;
  else if (age > 50) riskScore += 0.08;

  if (data.weight && data.height) {
    const bmi = data.weight / ((data.height / 100) ** 2);
    if (bmi >= 30) {
      riskScore += 0.15;
      factors.push(`Obesity (BMI ${bmi.toFixed(1)}) increases risk`);
    } else if (bmi >= 25) {
      riskScore += 0.08;
      factors.push(`Overweight (BMI ${bmi.toFixed(1)}) slightly increases risk`);
    }
  }

  if (data.exerciseMinutes && data.exerciseMinutes < 150) {
    riskScore += 0.1;
    factors.push('Insufficient exercise (<150 min/week)');
    recommendations.push('Aim for 150+ minutes of moderate exercise per week');
  }

  let riskLevel: 'low' | 'moderate' | 'high' | 'critical';
  if (riskScore >= 0.7) riskLevel = 'critical';
  else if (riskScore >= 0.5) riskLevel = 'high';
  else if (riskScore >= 0.3) riskLevel = 'moderate';
  else riskLevel = 'low';

  if (riskLevel === 'low' && recommendations.length === 0) {
    recommendations.push('Maintain current healthy lifestyle');
  }

  return {
    type: 'hypertension',
    riskLevel,
    riskScore: Math.min(riskScore, 1.0),
    factors: factors.length > 0 ? factors : ['No significant risk factors detected'],
    recommendations,
    confidence: 0.85
  };
}

function assessDiabetesRisk(data: HealthData): RiskAssessment | null {
  if (!data.bloodGlucose) return null;

  const factors: string[] = [];
  const recommendations: string[] = [];
  let riskScore = 0;

  const glucose = data.bloodGlucose;
  const age = data.age || 30;

  if (glucose >= 126) {
    riskScore += 0.5;
    factors.push('Diabetic range - fasting glucose ≥126 mg/dL');
    recommendations.push('⚠️ See doctor immediately for diabetes diagnosis');
  } else if (glucose >= 100) {
    riskScore += 0.3;
    factors.push('Prediabetes - fasting glucose 100-125 mg/dL');
    recommendations.push('Focus on preventing Type 2 diabetes through lifestyle changes');
  }

  if (data.weight && data.height) {
    const bmi = data.weight / ((data.height / 100) ** 2);
    if (bmi >= 30) {
      riskScore += 0.2;
      factors.push(`Obesity (BMI ${bmi.toFixed(1)}) increases diabetes risk`);
      recommendations.push('Weight loss of 5-10% can significantly reduce risk');
    } else if (bmi >= 25) {
      riskScore += 0.1;
    }
  }

  if (age >= 45) {
    riskScore += 0.15;
    factors.push('Age 45+ increases Type 2 diabetes risk');
  }

  let riskLevel: 'low' | 'moderate' | 'high' | 'critical';
  if (riskScore >= 0.7) riskLevel = 'critical';
  else if (riskScore >= 0.5) riskLevel = 'high';
  else if (riskScore >= 0.3) riskLevel = 'moderate';
  else riskLevel = 'low';

  if (riskLevel === 'low' && recommendations.length === 0) {
    recommendations.push('Maintain healthy diet and exercise routine');
  }

  return {
    type: 'diabetes',
    riskLevel,
    riskScore: Math.min(riskScore, 1.0),
    factors: factors.length > 0 ? factors : ['No significant risk factors detected'],
    recommendations,
    confidence: 0.80
  };
}

function assessSleepDisorderRisk(data: HealthData): RiskAssessment | null {
  if (!data.sleepHours) return null;

  const factors: string[] = [];
  const recommendations: string[] = [];
  let riskScore = 0;

  const sleepHours = data.sleepHours;

  if (sleepHours < 5) {
    riskScore += 0.4;
    factors.push('Severe sleep deprivation (<5 hours)');
    recommendations.push('⚠️ Consult sleep specialist - severe health risk');
  } else if (sleepHours < 6) {
    riskScore += 0.3;
    factors.push('Sleep deprivation (<6 hours)');
    recommendations.push('Prioritize getting 7-9 hours of sleep');
  } else if (sleepHours < 7) {
    riskScore += 0.15;
    factors.push('Insufficient sleep (6-7 hours)');
    recommendations.push('Aim for 7-9 hours of sleep per night');
  }

  if (data.weight && data.height) {
    const bmi = data.weight / ((data.height / 100) ** 2);
    if (bmi >= 30) {
      riskScore += 0.2;
      factors.push('Obesity increases sleep apnea risk');
    }
  }

  let riskLevel: 'low' | 'moderate' | 'high' | 'critical';
  if (riskScore >= 0.6) riskLevel = 'high';
  else if (riskScore >= 0.3) riskLevel = 'moderate';
  else riskLevel = 'low';

  if (riskLevel === 'low' && recommendations.length === 0) {
    recommendations.push('Maintain consistent sleep schedule');
  }

  return {
    type: 'sleep_disorder',
    riskLevel,
    riskScore: Math.min(riskScore, 1.0),
    factors: factors.length > 0 ? factors : ['No significant sleep issues detected'],
    recommendations,
    confidence: 0.75
  };
}

// ML API endpoints
const ML_API_BASE = Deno.env.get('ML_API_URL') || 'https://my-health-compass.vercel.app';
const ML_ENDPOINTS = {
  diabetes: `${ML_API_BASE}/api/predict-ml`,
  heartDisease: `${ML_API_BASE}/api/predict-heart-disease`,
  cardiovascular: `${ML_API_BASE}/api/predict-cardiovascular`
};

async function callMLModel(endpoint: string, data: any): Promise<any | null> {
  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });

    if (!response.ok) {
      console.error(`ML API error: ${response.status} ${response.statusText}`);
      return null;
    }

    const result = await response.json();
    return result.success ? result.data : null;
  } catch (error) {
    console.error(`ML API call failed:`, error);
    return null;
  }
}

serve(async (req) => {
  try {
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

    // Get all active users
    const { data: { users }, error: usersError } = await supabaseAdmin.auth.admin.listUsers()

    if (usersError || !users) {
      throw new Error(`Failed to fetch users: ${usersError?.message}`)
    }

    let analyzedCount = 0
    let notifiedCount = 0
    const errors = []

    for (const user of users) {
     try {
        // Fetch user's health data
        const { data: metrics } = await supabaseAdmin
          .from('health_metrics')
          .select('*')
          .eq('user_id', user.id)
          .order('recorded_at', { ascending: false })
          .limit(20)

        if (!metrics || metrics.length === 0) continue

        // Get latest values
        const latestBP = metrics.find((m: any) => m.metric_type === 'blood_pressure')
        const latestGlucose = metrics.find((m: any) => m.metric_type === 'blood_glucose')
        const latestWeight = metrics.find((m: any) => m.metric_type === 'weight')
        const latestHeartRate = metrics.find((m: any) => m.metric_type === 'heart_rate')

        // Get sleep data
        const { data: sleepData } = await supabaseAdmin
          .from('sleep')
          .select('duration_hours')
          .eq('user_id', user.id)
          .order('sleep_start', { ascending: false })
          .limit(7)

        const avgSleep = sleepData && sleepData.length > 0
          ? sleepData.reduce((sum: number, s: any) => sum + s.duration_hours, 0) / sleepData.length
          : undefined

        // Get activity data
        const sevenDaysAgo = new Date()
        sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7)

        const { data: activities } = await supabaseAdmin
          .from('activities')
          .select('duration_minutes')
          .eq('user_id', user.id)
          .gte('started_at', sevenDaysAgo.toISOString())

        const weeklyExercise = activities
          ? activities.reduce((sum: number, a: any) => sum + (a.duration_minutes || 0), 0)
          : undefined

        // Get profile for age
        const { data: profile } = await supabaseAdmin
          .from('profiles')
          .select('date_of_birth, height')
          .eq('id', user.id)
          .single()

        const age = profile?.date_of_birth
          ? Math.floor((new Date().getTime() - new Date(profile.date_of_birth).getTime()) / (365.25 * 24 * 60 * 60 * 1000))
          : undefined

        // Prepare health data
        const healthData: HealthData = {
          systolicBP: latestBP?.value,
          diastolicBP: latestBP?.value_secondary,
          heartRate: latestHeartRate?.value,
          bloodGlucose: latestGlucose?.value,
          weight: latestWeight?.value,
          height: profile?.height,
          age,
          sleepHours: avgSleep,
          exerciseMinutes: weeklyExercise,
        }

        const bmi = (healthData.weight && healthData.height) 
          ? healthData.weight / ((healthData.height / 100) ** 2) 
          : undefined;

        // Assess all risks using ML models when possible
        const risks: RiskAssessment[] = []
        
        // 1. DIABETES RISK - Use ML if data available
        if (healthData.bloodGlucose && bmi && age) {
          console.log(`Using ML diabetes model for user ${user.id}`);
          const diabetesMLResult = await callMLModel(ML_ENDPOINTS.diabetes, {
            pregnancies: 0, // Not tracked, use default
            glucose: healthData.bloodGlucose,
            blood_pressure: healthData.systolicBP || 120,
            skin_thickness: 0, // Not tracked
            insulin: 0, // Not tracked
            bmi: bmi,
            diabetes_pedigree: 0.5, // Not tracked, use average
            age: age
          });

          if (diabetesMLResult) {
            risks.push({
              type: 'diabetes',
              riskLevel: diabetesMLResult.riskLevel,
              riskScore: diabetesMLResult.riskScore,
              factors: diabetesMLResult.factors || [],
              recommendations: diabetesMLResult.recommendations || [],
              confidence: diabetesMLResult.confidence
            });
          } else {
            // Fallback to rule-based
            const diabetesRisk = assessDiabetesRisk(healthData);
            if (diabetesRisk) risks.push(diabetesRisk);
          }
        } else {
          // Use rule-based if insufficient data for ML
          const diabetesRisk = assessDiabetesRisk(healthData);
          if (diabetesRisk) risks.push(diabetesRisk);
        }
        
        // 2. CARDIOVASCULAR RISK - Use ML if comprehensive data available
        if (age && healthData.systolicBP && healthData.diastolicBP && bmi && healthData.bloodGlucose) {
          console.log(`Using ML cardiovascular model for user ${user.id}`);
          
          // Get additional data from health metrics if available
          const cholesterol = metrics.find((m: any) => m.metric_type === 'cholesterol')?.value || 200;
          
          const cardiovascularMLResult = await callMLModel(ML_ENDPOINTS.cardiovascular, {
            age: age,
            sex: 0, // Not tracked, use default (would need from profile)
            cigsPerDay: 0, // Not tracked
            BPMeds: 0, // Not tracked
            prevalentStroke: 0, // Not tracked
            prevalentHyp: (healthData.systolicBP > 140 || healthData.diastolicBP > 90) ? 1 : 0,
            diabetes: healthData.bloodGlucose > 126 ? 1 : 0,
            totChol: cholesterol,
            sysBP: healthData.systolicBP,
            diaBP: healthData.diastolicBP,
            BMI: bmi,
            heartRate: healthData.heartRate || 75,
            glucose: healthData.bloodGlucose
          });

          if (cardiovascularMLResult) {
            risks.push({
              type: 'cardiovascular',
              riskLevel: cardiovascularMLResult.riskLevel,
              riskScore: cardiovascularMLResult.riskScore,
              factors: cardiovascularMLResult.factors || [],
              recommendations: cardiovascularMLResult.recommendations || [],
              confidence: cardiovascularMLResult.confidence
            });
          }
        }
        
        // 3. HYPERTENSION - Use rule-based (can add ML later)
        const hyperRisk = assessHypertensionRisk(healthData);
        if (hyperRisk) risks.push(hyperRisk);
        
        // 4. SLEEP DISORDER - Use rule-based
        const sleepRisk = assessSleepDisorderRisk(healthData);
        if (sleepRisk) risks.push(sleepRisk);

        if (risks.length === 0) continue

        analyzedCount++

        // Save risk assessments
        for (const risk of risks) {
          await supabaseAdmin
            .from('health_risk_assessments')
            .insert({
              user_id: user.id,
              risk_type: risk.type,
              risk_level: risk.riskLevel,
              risk_score: risk.riskScore,
              factors: risk.factors,
              recommendations: risk.recommendations,
              confidence: risk.confidence,
            })

          // Send notification for high/critical risks
          if (risk.riskLevel === 'high' || risk.riskLevel === 'critical') {
            const emoji = risk.riskLevel === 'critical' ? '🔴' : '🟠'
            const typeLabel = risk.type.replace('_', ' ').replace(/\b\w/g, (l: string) => l.toUpperCase())
            
            await supabaseAdmin
              .from('notifications')
              .insert({
                user_id: user.id,
                title: `${emoji} ${typeLabel} Risk Alert`,
                message: `${risk.riskLevel.toUpperCase()} risk detected (${(risk.riskScore * 100).toFixed(0)}%). ${risk.factors[0] || 'Check AI Insights for details.'}`,
                type: risk.riskLevel === 'critical' ? 'error' : 'warning',
                action_url: '/ai-insights'
              })

            notifiedCount++
          }
        }
      } catch (userError) {
        console.error(`Error analyzing user ${user.id}:`, userError)
        errors.push({
          userId: user.id,
          error: userError instanceof Error ? userError.message : 'Unknown error'
        })
      }
    }

    return new Response(
      JSON.stringify({
        success: true,
        analyzed: analyzedCount,
        notified: notifiedCount,
        totalUsers: users.length,
        errors: errors.length > 0 ? errors : undefined,
        timestamp: new Date().toISOString()
      }),
      {
        headers: { 'Content-Type': 'application/json' }
      }
    )

  } catch (error) {
    console.error('Edge function error:', error)
    return new Response(
      JSON.stringify({
        error: 'Internal server error',
        details: error instanceof Error ? error.message : 'Unknown'
      }),
      {
        status: 500,
        headers: { 'Content-Type': 'application/json' }
      }
    )
  }
})
