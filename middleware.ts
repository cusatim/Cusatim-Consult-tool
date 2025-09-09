/**
 * Edge-Level Rate Limiting & Security Middleware
 * 
 * This is one of 5 distinct rate limiting systems (see lib/rate-limiter.ts for full overview):
 * - PURPOSE: Edge-level protection BEFORE requests hit application logic
 * - PROTECTS: All /api/* routes with path-specific limits
 * - FEATURES: Dynamic limits based on authentication status, security headers
 * 
 * DO NOT consolidate with other rate limiters - this provides first-line defense
 * and works in conjunction with application-level rate limiting for defense in depth.
 */

import { NextRequest, NextResponse } from 'next/server'
import { getToken } from 'next-auth/jwt'
import { recordMiddlewareRouting, isInRedirectLoop, clearRedirectLoopState } from '@/lib/routing-monitor'

// In-memory store for rate limiting (in production, use Redis for distributed systems)
const rateLimitStore = new Map<string, { count: number; resetTime: number }>()

// Clean up expired entries every 5 minutes
if (typeof global !== 'undefined' && !global.rateLimitCleanupInterval) {
  global.rateLimitCleanupInterval = setInterval(() => {
    const now = Date.now()
    for (const [key, entry] of rateLimitStore.entries()) {
      if (now > entry.resetTime) {
        rateLimitStore.delete(key)
      }
    }
  }, 5 * 60 * 1000)
}

async function handleRateLimit(
  request: NextRequest, 
  identifier: string, 
  config: { maxRequests: number; windowMs: number }
) {
  const now = Date.now()
  const resetTime = now + config.windowMs
  const key = `${identifier}:${request.nextUrl.pathname}`
  
  let entry = rateLimitStore.get(key)
  
  if (!entry || now > entry.resetTime) {
    entry = { count: 1, resetTime }
    rateLimitStore.set(key, entry)
  } else if (entry.count >= config.maxRequests) {
    // Rate limit exceeded
    return NextResponse.json(
      { error: 'Too many requests. Please try again later.' },
      { 
        status: 429,
        headers: {
          'X-RateLimit-Limit': config.maxRequests.toString(),
          'X-RateLimit-Remaining': '0',
          'X-RateLimit-Reset': new Date(entry.resetTime).toISOString(),
          'Retry-After': Math.ceil((entry.resetTime - now) / 1000).toString(),
        }
      }
    )
  } else {
    entry.count++
    rateLimitStore.set(key, entry)
  }
  
  return null // No rate limit hit
}

export async function middleware(request: NextRequest) {
  const pathname = request.nextUrl.pathname
  
  // Get IP address for rate limiting
  const ip = request.headers.get('x-forwarded-for')?.split(',')[0] || 
             request.headers.get('x-real-ip') || 
             request.ip || 
             'unknown'
             
  // Handle onboarding routing for authenticated users
  // IMPORTANT: Middleware must ONLY use JWT token data - no database calls!
  // Token updates happen through the NextAuth session update mechanism
  const token = await getToken({ req: request })
  
  // Log token state for debugging
  if (token && (pathname === '/dashboard' || pathname === '/onboarding')) {
    console.log('🔐 Middleware routing decision:', {
      path: pathname,
      userId: token.id,
      onboardingCompleted: token.onboardingCompleted,
      firstTimeUser: token.firstTimeUser
    })
  }
  
  // Redirect authenticated users away from auth pages
  if (token && pathname.startsWith('/auth/')) {
    const redirectPath = token.onboardingCompleted ? '/dashboard' : '/onboarding'
    
    // Check for redirect loop
    if (isInRedirectLoop(token.id as string, pathname, redirectPath)) {
      console.warn('🔄 Redirect loop detected, clearing state:', {
        userId: token.id,
        from: pathname,
        to: redirectPath
      })
      clearRedirectLoopState(token.id as string)
      // Still proceed with redirect after clearing state
    }
    
    // Record the routing event
    recordMiddlewareRouting(token.id as string, pathname, redirectPath, token)
    
    const url = request.nextUrl.clone()
    url.pathname = redirectPath
    return NextResponse.redirect(url)
  }
  
  // Protect dashboard and other routes - redirect to onboarding if not completed
  if (token && !token.onboardingCompleted && pathname === '/dashboard') {
    recordMiddlewareRouting(token.id as string, pathname, '/onboarding', token)
    const url = request.nextUrl.clone()
    url.pathname = '/onboarding'
    return NextResponse.redirect(url)
  }
  
  // Redirect completed users away from onboarding to dashboard
  if (token && token.onboardingCompleted && pathname === '/onboarding') {
    recordMiddlewareRouting(token.id as string, pathname, '/dashboard', token)
    const url = request.nextUrl.clone()
    url.pathname = '/dashboard'
    return NextResponse.redirect(url)
  }
  
  // Protect authenticated routes - redirect unauthenticated users to signin
  const protectedRoutes = ['/', '/dashboard', '/onboarding', '/templates', '/playbook/create']
  const runOfShowRoutes = ['/run-of-show/create']
  
  if ((protectedRoutes.includes(pathname) || runOfShowRoutes.some(route => pathname.startsWith(route))) && !token) {
    const url = request.nextUrl.clone()
    url.pathname = '/auth/signin'
    url.searchParams.set('callbackUrl', pathname + request.nextUrl.search)
    return NextResponse.redirect(url)
  }
  
  // Protect routes that require onboarding completion
  const onboardingRequiredRoutes = ['/templates', '/playbook/create', '/run-of-show/create']
  if (token && !token.onboardingCompleted && onboardingRequiredRoutes.some(route => pathname.startsWith(route))) {
    const url = request.nextUrl.clone()
    url.pathname = '/onboarding'
    return NextResponse.redirect(url)
  }
  
  // Apply rate limiting to auth endpoints
  if (pathname.startsWith('/api/auth/')) {
    // More restrictive rate limiting for sensitive auth operations
    const authRateLimits = {
      '/api/auth/signin': { maxRequests: 5, windowMs: 15 * 60 * 1000 }, // 5 attempts per 15 minutes
      '/api/auth/callback': { maxRequests: 10, windowMs: 15 * 60 * 1000 }, // 10 per 15 minutes
      '/api/auth/signout': { maxRequests: 10, windowMs: 60 * 1000 }, // 10 per minute
      '/api/auth/session': { maxRequests: 100, windowMs: 60 * 1000 }, // 100 per minute
      '/api/auth/csrf': { maxRequests: 20, windowMs: 60 * 1000 }, // 20 per minute
      '/api/auth/providers': { maxRequests: 20, windowMs: 60 * 1000 }, // 20 per minute
    }
    
    // Check if this specific path has rate limiting
    const config = authRateLimits[pathname as keyof typeof authRateLimits]
    if (config) {
      const rateLimitResponse = await handleRateLimit(request, ip, config)
      if (rateLimitResponse) {
        return rateLimitResponse
      }
    }
  }
  
  // Apply rate limiting to GraphQL endpoint
  if (pathname === '/api/graphql') {
    const token = await getToken({ req: request })
    const identifier = token?.email || ip
    
    const config = token 
      ? { maxRequests: 200, windowMs: 60 * 1000 } // Authenticated: 200/minute
      : { maxRequests: 50, windowMs: 60 * 1000 }  // Anonymous: 50/minute
    
    const rateLimitResponse = await handleRateLimit(request, identifier, config)
    if (rateLimitResponse) {
      return rateLimitResponse
    }
  }
  
  // Apply rate limiting to other API endpoints
  if (pathname.startsWith('/api/') && !pathname.startsWith('/api/auth/')) {
    const token = await getToken({ req: request })
    const identifier = token?.email || ip
    
    const config = token 
      ? { maxRequests: 100, windowMs: 60 * 1000 } // Authenticated: 100/minute
      : { maxRequests: 30, windowMs: 60 * 1000 }  // Anonymous: 30/minute
    
    const rateLimitResponse = await handleRateLimit(request, identifier, config)
    if (rateLimitResponse) {
      return rateLimitResponse
    }
  }
  
  // Create response and apply security headers
  const response = NextResponse.next()
  
  // Apply comprehensive security headers
  // X-Content-Type-Options: Prevents MIME type sniffing
  response.headers.set('X-Content-Type-Options', 'nosniff')
  
  // X-Frame-Options: Prevents clickjacking attacks
  response.headers.set('X-Frame-Options', 'DENY')
  
  // X-XSS-Protection: Legacy XSS protection for older browsers
  response.headers.set('X-XSS-Protection', '1; mode=block')
  
  // Referrer-Policy: Controls referrer information sent with requests
  response.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin')
  
  // Permissions-Policy: Restricts browser features
  response.headers.set('Permissions-Policy', 'camera=(), microphone=(), geolocation=()')
  
  // Strict-Transport-Security: Forces HTTPS connections in production
  if (process.env.NODE_ENV === 'production') {
    response.headers.set(
      'Strict-Transport-Security',
      'max-age=31536000; includeSubDomains; preload'
    )
  }
  
  // Content-Security-Policy: Restricts resource loading to prevent XSS and injection attacks
  const cspDirectives = [
    "default-src 'self'",
    "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://cdn.vercel-insights.com",
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: https: blob:",
    "font-src 'self' data:",
    "connect-src 'self' https://api.vercel.com",
    "frame-ancestors 'none'",
  ]
  
  response.headers.set('Content-Security-Policy', cspDirectives.join('; '))
  
  return response
}

export const config = {
  matcher: [
    // Match all API routes
    '/api/:path*',
    // Match auth pages for authenticated user redirects
    '/auth/:path*',
    // Match dashboard and onboarding for protection
    '/dashboard',
    '/onboarding',
    // Match run-of-show routes
    '/run-of-show/:path*',
    // Exclude static files and images
    '/((?!_next/static|_next/image|favicon.ico|.*\\..*).*)',
  ],
}