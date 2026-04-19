import { createAdminClient } from '@/lib/supabase/server'
import { NextRequest } from 'next/server'

interface RateLimitConfig {
  windowMs: number // Time window in milliseconds
  maxRequests: number // Max requests per window
}

const DEFAULT_CONFIG: RateLimitConfig = {
  windowMs: 60 * 1000, // 1 minute
  maxRequests: 60, // 60 requests per minute
}

const ENDPOINT_CONFIGS: Record<string, RateLimitConfig> = {
  '/api/auth': {
    windowMs: 15 * 60 * 1000, // 15 minutes
    maxRequests: 5, // 5 auth attempts per 15 minutes
  },
  '/forgot-password': {
    windowMs: 60 * 60 * 1000, // 1 hour
    maxRequests: 3, // 3 password reset emails per hour
  },
  '/signup': {
    windowMs: 60 * 60 * 1000, // 1 hour
    maxRequests: 3, // 3 signup attempts per hour
  },
}

function getConfig(pathname: string): RateLimitConfig {
  for (const [endpoint, config] of Object.entries(ENDPOINT_CONFIGS)) {
    if (pathname.startsWith(endpoint)) {
      return config
    }
  }
  return DEFAULT_CONFIG
}

function getIdentifier(request: NextRequest): string {
  // Try to get IP from various headers
  const forwardedFor = request.headers.get('x-forwarded-for')
  const realIp = request.headers.get('x-real-ip')
  const cfConnectingIp = request.headers.get('cf-connecting-ip')
  
  const ip = forwardedFor?.split(',')[0] || realIp || cfConnectingIp || 'unknown'
  
  return ip
}

export async function checkRateLimit(
  request: NextRequest,
  pathname: string
): Promise<{ allowed: boolean; limit: number; remaining: number; reset: number }> {
  try {
    const identifier = getIdentifier(request)
    const config = getConfig(pathname)
    const supabase = createAdminClient()

    const windowStart = new Date(Date.now() - config.windowMs)

    // Get or create rate limit entry
    const { data: existing, error: fetchError } = await supabase
      .from('rate_limits')
      .select('*')
      .eq('identifier', identifier)
      .eq('endpoint', pathname)
      .gte('window_start', windowStart.toISOString())
      .single()

    if (fetchError && fetchError.code !== 'PGRST116') {
      // PGRST116 is "not found" - other errors should be logged
      console.error('Rate limit fetch error:', fetchError)
      // Allow request on error (fail open)
      return {
        allowed: true,
        limit: config.maxRequests,
        remaining: config.maxRequests - 1,
        reset: Date.now() + config.windowMs,
      }
    }

    if (!existing) {
      // Create new rate limit entry
      const { error: insertError } = await supabase
        .from('rate_limits')
        .insert({
          identifier,
          endpoint: pathname,
          request_count: 1,
          window_start: new Date().toISOString(),
        })

      if (insertError) {
        console.error('Rate limit insert error:', insertError)
      }

      return {
        allowed: true,
        limit: config.maxRequests,
        remaining: config.maxRequests - 1,
        reset: Date.now() + config.windowMs,
      }
    }

    // Check if limit exceeded
    if (existing.request_count >= config.maxRequests) {
      const resetTime = new Date(existing.window_start).getTime() + config.windowMs
      return {
        allowed: false,
        limit: config.maxRequests,
        remaining: 0,
        reset: resetTime,
      }
    }

    // Increment counter
    const { error: updateError } = await supabase
      .from('rate_limits')
      .update({ request_count: existing.request_count + 1 })
      .eq('id', existing.id)

    if (updateError) {
      console.error('Rate limit update error:', updateError)
    }

    const resetTime = new Date(existing.window_start).getTime() + config.windowMs

    return {
      allowed: true,
      limit: config.maxRequests,
      remaining: config.maxRequests - (existing.request_count + 1),
      reset: resetTime,
    }
  } catch (error) {
    console.error('Rate limit error:', error)
    // Fail open - allow request on error
    return {
      allowed: true,
      limit: DEFAULT_CONFIG.maxRequests,
      remaining: DEFAULT_CONFIG.maxRequests - 1,
      reset: Date.now() + DEFAULT_CONFIG.windowMs,
    }
  }
}

export function rateLimitHeaders(result: {
  limit: number
  remaining: number
  reset: number
}): Record<string, string> {
  return {
    'X-RateLimit-Limit': result.limit.toString(),
    'X-RateLimit-Remaining': result.remaining.toString(),
    'X-RateLimit-Reset': new Date(result.reset).toISOString(),
  }
}
