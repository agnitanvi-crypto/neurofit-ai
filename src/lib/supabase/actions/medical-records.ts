'use server'

import { createClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'
import { cache } from 'react'

export interface MedicalRecord {
  id: string
  user_id: string
  record_type: 'lab_report' | 'prescription' | 'imaging' | 'vaccination' | 'consultation' | 'diagnosis' | 'other'
  title: string
  description: string | null
  file_url: string | null
  file_name: string | null
  file_size_bytes: number | null
  doctor_name: string | null
  facility_name: string | null
  record_date: string
  created_at: string
}

// Query functions
export const getMedicalRecords = cache(async (): Promise<MedicalRecord[]> => {
  const supabase = await createClient()
  
  const { data: { user } } = await supabase.auth.getUser()
  
  if (!user) return []

  const { data, error } = await supabase
    .from('medical_records')
    .select('*')
    .eq('user_id', user.id)
    .order('record_date', { ascending: false })

  if (error) {
    console.error('Error fetching medical records:', error)
    return []
  }

  return data || []
})

// Server actions
export async function addMedicalRecord(record: Omit<MedicalRecord, 'id' | 'user_id' | 'created_at'>) {
  const supabase = await createClient()
  
  const { data: { user } } = await supabase.auth.getUser()
  
  if (!user) throw new Error('Not authenticated')

  const { data, error } = await supabase
    .from('medical_records')
    .insert([{ ...record, user_id: user.id }])
    .select()
    .single()

  if (error) throw error

  revalidatePath('/medical-records')
  return data
}
