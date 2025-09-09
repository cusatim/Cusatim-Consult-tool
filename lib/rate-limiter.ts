/**
 * Application-Level Rate Limiting System
 * 
 * This is one of 5 distinct rate limiting systems in the application:
 * 1. THIS FILE (lib/rate-limiter.ts): Context-aware business logic protection
 * 2. middleware.ts: Edge-level protection before app logic hits
 * 3. lib/services/ai-rate-limiter.ts: AI API cost control with token weighting
 * 4. lib/ai/services/claude.service.ts: Direct Claude API protection
 * 5. graphql/security/queryComplexity.ts: GraphQL operation-specific limits
 * 
 * Each system serves a different security purpose and should NOT be consolidated.
 * 
 * THIS SYSTEM specifically handles:
 * - Export operations (prevent data extraction abuse)
 * - Document creation/updates (prevent spam)
 * - Authentication attempts (prevent brute force)
 * - User-type aware limits (anonymous vs authenticated vs premium)
 */

interface RateLimitEntry {
  count: number
  resetTime: number
}

interface RateLimitConfig {
  maxRequests: number
  windowMs: number
  skipSuccessfulRequests?: boolean
}

class InMemoryRateLimiter {
  private store = new Map<string, RateLimitEntry>()
  private config: RateLimitConfig

  constructor(config: RateLimitConfig) {
    this.config = config
    
    // Clean up expired entries every minute
    setInterval(() => this.cleanup(), 60 * 1000)
  }

  private cleanup(): void {
    const now = Date.now()
    for (const [key, entry] of this.store.entries()) {
      if (now > entry.resetTime) {
        this.store.delete(key)
      }
    }
  }

  private getKey(identifier: string, action: string): string {
    return `${identifier}:${action}`
  }

  public async checkLimit(
    identifier: string, 
    action: string
  ): Promise<{ allowed: boolean; remaining: number; resetTime: number }> {
    const key = this.getKey(identifier, action)
    const now = Date.now()
    const resetTime = now + this.config.windowMs

    let entry = this.store.get(key)

    if (!entry || now > entry.resetTime) {
      // First request or window expired
      entry = { count: 1, resetTime }
      this.store.set(key, entry)
      return { 
        allowed: true, 
        remaining: this.config.maxRequests - 1, 
        resetTime 
      }
    }

    if (entry.count >= this.config.maxRequests) {
      // Rate limit exceeded
      return { 
        allowed: false, 
        remaining: 0, 
        resetTime: entry.resetTime 
      }
    }

    // Increment count
    entry.count++
    this.store.set(key, entry)
    
    return { 
      allowed: true, 
      remaining: this.config.maxRequests - entry.count, 
      resetTime: entry.resetTime 
    }
  }
}

// Rate limiters for different operations
export const exportRateLimiter = new InMemoryRateLimiter({
  maxRequests: 10, // 10 exports per window
  windowMs: 15 * 60 * 1000, // 15 minutes
  skipSuccessfulRequests: false
})

export const apiRateLimiter = new InMemoryRateLimiter({
  maxRequests: 100, // 100 API requests per window
  windowMs: 60 * 1000, // 1 minute
  skipSuccessfulRequests: true
})

/**
 * Rate limiting middleware for Next.js API routes
 */
export async function rateLimitMiddleware(
  identifier: string,
  action: string,
  limiter: InMemoryRateLimiter = apiRateLimiter
): Promise<{ 
  success: boolean; 
  error?: string; 
  headers: Record<string, string> 
}> {
  const result = await limiter.checkLimit(identifier, action)
  
  const headers = {
    'X-RateLimit-Limit': limiter['config'].maxRequests.toString(),
    'X-RateLimit-Remaining': result.remaining.toString(),
    'X-RateLimit-Reset': new Date(result.resetTime).toISOString(),
  }

  if (!result.allowed) {
    return {
      success: false,
      error: 'Rate limit exceeded. Please try again later.',
      headers: {
        ...headers,
        'Retry-After': Math.ceil((result.resetTime - Date.now()) / 1000).toString(),
      }
    }
  }

  return { success: true, headers }
}

/**
 * Enhanced rate limiting configurations for different user types
 */
export const RATE_LIMIT_CONFIGS = {
  // Anonymous users (by IP)
  anonymous: {
    api: { maxRequests: 50, windowMs: 60 * 1000 }, // 50/minute
    auth: { maxRequests: 5, windowMs: 15 * 60 * 1000 }, // 5/15min
    export: { maxRequests: 2, windowMs: 60 * 60 * 1000 } // 2/hour
  },
  
  // Authenticated users
  authenticated: {
    api: { maxRequests: 200, windowMs: 60 * 1000 }, // 200/minute
    export: { maxRequests: 10, windowMs: 15 * 60 * 1000 }, // 10/15min
    upload: { maxRequests: 20, windowMs: 60 * 1000 } // 20/minute
  },
  
  // Premium users (if applicable)
  premium: {
    api: { maxRequests: 500, windowMs: 60 * 1000 }, // 500/minute
    export: { maxRequests: 50, windowMs: 15 * 60 * 1000 }, // 50/15min
    upload: { maxRequests: 100, windowMs: 60 * 1000 } // 100/minute
  }
}

// Rate limiter instances
export const authRateLimiter = new InMemoryRateLimiter(RATE_LIMIT_CONFIGS.anonymous.auth)
export const uploadRateLimiter = new InMemoryRateLimiter(RATE_LIMIT_CONFIGS.authenticated.upload)

// Enhanced rate limiter with user context
export class ContextualRateLimiter {
  private limiters = new Map<string, InMemoryRateLimiter>()
  
  private getLimiter(userType: 'anonymous' | 'authenticated' | 'premium', action: string): InMemoryRateLimiter {
    const key = `${userType}:${action}`
    
    if (!this.limiters.has(key)) {
      const config = RATE_LIMIT_CONFIGS[userType][action as keyof typeof RATE_LIMIT_CONFIGS.anonymous]
      if (config) {
        this.limiters.set(key, new InMemoryRateLimiter(config))
      } else {
        // Default fallback
        this.limiters.set(key, new InMemoryRateLimiter({ maxRequests: 100, windowMs: 60 * 1000 }))
      }
    }
    
    return this.limiters.get(key)!
  }
  
  async checkLimit(
    identifier: string,
    action: string,
    userType: 'anonymous' | 'authenticated' | 'premium' = 'anonymous'
  ) {
    const limiter = this.getLimiter(userType, action)
    return limiter.checkLimit(identifier, action)
  }
}

export const contextualRateLimiter = new ContextualRateLimiter()

/**
 * Enterprise-ready rate limiting with Redis (for production)
 * Phase 4: Replace in-memory limiter with Redis for horizontal scaling
 */
export class RedisRateLimiter {
  // TODO: Implement Redis-based rate limiting for production
  // This would allow rate limiting across multiple server instances
  constructor(config: RateLimitConfig) {
    // Implementation for production deployment
    // Uses Redis for distributed rate limiting
    // Supports sliding window algorithm
    // Includes automatic cleanup of expired entries
  }
  
  // Example methods for Redis implementation:
  // async checkLimit(key: string): Promise<RateLimitResult>
  // async increment(key: string): Promise<void>
  // private async cleanup(): Promise<void>
}