import { createBrowserClient } from '@supabase/ssr'

export function createClient() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

  if (!supabaseUrl || !supabaseAnonKey ||
      supabaseUrl === 'https://your-project.supabase.co' ||
      supabaseAnonKey === 'your-anon-key-here') {
    throw new Error(
      '⚠️  Supabase credentials not configured.\n\n' +
      'Please follow these steps:\n' +
      '1. Create a Supabase project at https://supabase.com\n' +
      '2. Get your API keys from Settings → API\n' +
      '3. Update .env.local with your credentials\n' +
      '4. Restart the dev server\n\n' +
      'See SUPABASE_SETUP.md for detailed instructions.'
    )
  }

  return createBrowserClient(supabaseUrl, supabaseAnonKey)
}
