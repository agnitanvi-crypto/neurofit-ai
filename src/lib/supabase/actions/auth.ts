'use server'

import { createClient, createAdminClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { sendEmail, getPasswordResetEmailHTML, getSignupConfirmationEmailHTML } from '@/lib/email/resend'

export async function logout() {
  const supabase = await createClient()
  
  const { error } = await supabase.auth.signOut()
  
  if (error) {
    console.error('Error signing out:', error)
    throw new Error('Failed to sign out')
  }

  revalidatePath('/', 'layout')
  redirect('/login')
}

export async function sendPasswordResetWithResend(email: string) {
  try {
    const supabaseAdmin = createAdminClient()
    
    // Use Supabase Admin API to generate reset token
    const { data, error } = await supabaseAdmin.auth.admin.generateLink({
      type: 'recovery',
      email: email,
    })
    
    if (error || !data.properties?.action_link) {
      console.error('Error generating reset link:', error)
      throw new Error('Failed to generate reset link')
    }

    // Send custom email via Resend
    const resetUrl = data.properties.action_link
    const html = getPasswordResetEmailHTML(email, resetUrl)
    
    const result = await sendEmail({
      to: email,
      subject: 'Reset Your Password - NeuroFit AI',
      html,
    })
    
    if (!result.success) {
      throw new Error('Failed to send password reset email')
    }

    return { success: true }
  } catch (error) {
    console.error('Error in sendPasswordResetWithResend:', error)
    throw error
  }
}

export async function sendSignupConfirmationEmail(email: string) {
  try {
    const supabaseAdmin = createAdminClient()
    
    // Generate email confirmation link using magiclink type
    // This will confirm their email when they click it
    const { data, error } = await supabaseAdmin.auth.admin.generateLink({
      type: 'magiclink',
      email: email,
    })
    
    if (error || !data.properties?.action_link) {
      console.error('Error generating confirmation link:', error)
      throw new Error('Failed to generate confirmation link')
    }

    // Send custom email via Resend
    const confirmUrl = data.properties.action_link
    const html = getSignupConfirmationEmailHTML(email, confirmUrl)
    
    const result = await sendEmail({
      to: email,
      subject: 'Welcome to NeuroFit AI - Confirm Your Email',
      html,
    })
    
    if (!result.success) {
      throw new Error('Failed to send confirmation email')
    }

    return { success: true }
  } catch (error) {
    console.error('Error in sendSignupConfirmationEmail:', error)
    throw error
  }
}

export async function verifyEmail(token: string) {
  try {
    const supabase = await createClient()
    
    // Verify the token with Supabase
    const { data, error } = await supabase.auth.verifyOtp({
      token_hash: token,
      type: 'signup'
    })
    
    if (error) {
      console.error('Error verifying email:', error)
      return { success: false, error: error.message }
    }

    return { success: true, user: data.user }
  } catch (error) {
    console.error('Error in verifyEmail:', error)
    return { success: false, error: 'Failed to verify email' }
  }
}

export async function updatePassword(newPassword: string) {
  const supabase = await createClient()
  
  const { error } = await supabase.auth.updateUser({
    password: newPassword
  })
  
  if (error) {
    console.error('Error updating password:', error)
    
    // Handle specific error cases
    if (error.message.includes('same') || error.message.includes('different') || error.code === 'same_password') {
      return { success: false, error: 'New password must be different from your current password' }
    }
    
    return { success: false, error: error.message || 'Failed to update password' }
  }

  revalidatePath('/settings')
  return { success: true }
}
