import { type NextRequest, NextResponse } from 'next/server'
import { updateSession } from '@/lib/supabase/middleware'
import { checkRateLimit, rateLimitHeaders } from '@/lib/rate-limit'

// Endpoints that require rate limiting
const RATE_LIMITED_PATHS = [
  '/signup',
  '/login',
  '/forgot-password',
  '/api/auth',
]

function shouldRateLimit(pathname: string): boolean {
  return RATE_LIMITED_PATHS.some(path => pathname.startsWith(path))
}

export async function middleware(request: NextRequest) {
  // Check rate limit for sensitive endpoints
  if (shouldRateLimit(request.nextUrl.pathname)) {
    const result = await checkRateLimit(request, request.nextUrl.pathname)
    
    if (!result.allowed) {
      const resetDate = new Date(result.reset)
      const retryAfter = Math.ceil((result.reset - Date.now()) / 1000)
      
      return new NextResponse(
        JSON.stringify({
          error: 'Too many requests',
          message: `Rate limit exceeded. Try again after ${resetDate.toLocaleTimeString()}`,
          retryAfter,
        }),
        {
          status: 429,
          headers: {
            'Content-Type': 'application/json',
            'Retry-After': retryAfter.toString(),
            ...rateLimitHeaders(result),
          },
        }
      )
    }
    
    // Add rate limit headers to successful requests
    const response = await updateSession(request)
    
    Object.entries(rateLimitHeaders(result)).forEach(([key, value]) => {
      response.headers.set(key, value)
    })
    
    return response
  }
  
  // Regular session update for non-rate-limited paths
  return await updateSession(request)
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico, *.svg, *.png (static assets)
     */
    '/((?!_next/static|_next/image|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|json|txt)$).*)',
  ],
}
