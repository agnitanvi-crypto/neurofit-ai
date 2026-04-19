'use server'

import { createClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'
import { cache } from 'react'

export interface Profile {
  id: string
  name: string
  email: string
  date_of_birth: string | null
  age: number | null
  gender: 'Male' | 'Female' | 'Other' | null
  height_cm: number | null
  weight_kg: number | null
  avatar_url: string | null
  created_at: string
  updated_at: string
}

// Lightweight auth check - only checks if user is authenticated
// Use this for page-level auth checks to avoid database query timing issues
export const getAuthUser = cache(async () => {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  return user
})

// Query functions
export const getProfile = cache(async (): Promise<Profile |null> => {
  const supabase = await createClient()
  
  const { data: { user } } = await supabase.auth.getUser()
  
  if (!user) return null

  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', user.id)
    .single()

  if (error) {
    console.error('Error fetching profile:', error)
    return null
  }

  return data
})

// Server actions
export async function updateProfile(updates: Partial<Profile>) {
  const supabase = await createClient()
  
  const { data: { user } } = await supabase.auth.getUser()
  
  if (!user) throw new Error('Not authenticated')

  const { data, error } = await supabase
    .from('profiles')
    .update(updates)
    .eq('id', user.id)
    .select()
    .single()

  if (error) throw error

  revalidatePath('/settings')
  return data
}
