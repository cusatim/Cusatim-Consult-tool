/**
 * AI Cost Control Rate Limiting System
 * 
 * This is one of 5 distinct rate limiting systems (see lib/rate-limiter.ts for full overview):
 * - PURPOSE: AI API cost control with sophisticated token weighting
 * - PROTECTS: Claude API calls from cost overruns and abuse
 * - FEATURES: Token weight calculation, burst protection, parallel limit checking
 * 
 * CRITICAL: This system cannot be simplified or merged with others because:
 * 1. Token weighting based on request complexity (maxTokens, streaming, etc.)
 * 2. Multiple simultaneous limits (minute/hour/day/global/burst)
 * 3. Cost calculation based on actual AI usage patterns
 * 4. Prevents financial damage from AI API abuse
 */

import { RateLimiterMemory, RateLimiterRes } from 'rate-limiter-flexible';

// Types
export interface RateLimitConfig {
  perMinute: number;
  perHour: number;
  perDay: number;
  burst: number;
}

export interface RateLimitResult {
  allowed: boolean;
  remainingPoints: number;
  msBeforeNext: number;
  resetAt: Date;
  reason?: string;
}

/**
 * AI Rate Limiter Class
 * Manages multiple rate limiting strategies for AI API calls
 */
export class AIRateLimiter {
  private static instance: AIRateLimiter;
  
  // Different rate limiters for different scopes
  private userMinuteLimiter: RateLimiterMemory;
  private userHourLimiter: RateLimiterMemory;
  private userDayLimiter: RateLimiterMemory;
  private globalMinuteLimiter: RateLimiterMemory;
  private burstLimiter: RateLimiterMemory;
  
  // Configuration
  private config: RateLimitConfig;

  private constructor() {
    // Load configuration from environment
    this.config = this.loadConfig();
    
    // Initialize rate limiters
    this.initializeLimiters();
  }

  /**
   * Get singleton instance
   */
  public static getInstance(): AIRateLimiter {
    if (!AIRateLimiter.instance) {
      AIRateLimiter.instance = new AIRateLimiter();
    }
    return AIRateLimiter.instance;
  }

  /**
   * Load configuration from environment
   */
  private loadConfig(): RateLimitConfig {
    return {
      perMinute: parseInt(process.env.AI_RATE_LIMIT_PER_MINUTE || '10'),
      perHour: parseInt(process.env.AI_RATE_LIMIT_PER_HOUR || '100'),
      perDay: parseInt(process.env.AI_RATE_LIMIT_PER_DAY || '1000'),
      burst: parseInt(process.env.AI_RATE_LIMIT_BURST || '5'),
    };
  }

  /**
   * Initialize all rate limiters
   */
  private initializeLimiters(): void {
    // Per-user per-minute limiter
    this.userMinuteLimiter = new RateLimiterMemory({
      points: this.config.perMinute,
      duration: 60, // 1 minute
      blockDuration: 60, // Block for 1 minute if exceeded
    });

    // Per-user per-hour limiter
    this.userHourLimiter = new RateLimiterMemory({
      points: this.config.perHour,
      duration: 3600, // 1 hour
      blockDuration: 300, // Block for 5 minutes if exceeded
    });

    // Per-user per-day limiter
    this.userDayLimiter = new RateLimiterMemory({
      points: this.config.perDay,
      duration: 86400, // 24 hours
      blockDuration: 3600, // Block for 1 hour if exceeded
    });

    // Global rate limiter (for all users combined)
    this.globalMinuteLimiter = new RateLimiterMemory({
      points: this.config.perMinute * 10, // 10x user limit
      duration: 60,
      blockDuration: 60,
    });

    // Burst limiter (for rapid consecutive requests)
    this.burstLimiter = new RateLimiterMemory({
      points: this.config.burst,
      duration: 10, // 10 seconds
      blockDuration: 10,
    });
  }

  /**
   * Check if a request is allowed
   */
  public async checkLimit(userId: string, weight: number = 1): Promise<RateLimitResult> {
    try {
      // Check all limiters in parallel
      const checks = await Promise.allSettled([
        this.userMinuteLimiter.consume(userId, weight),
        this.userHourLimiter.consume(userId, weight),
        this.userDayLimiter.consume(userId, weight),
        this.globalMinuteLimiter.consume('global', weight),
        this.burstLimiter.consume(userId, weight),
      ]);

      // Find any rejected limiter
      const rejected = checks.find(check => check.status === 'rejected');
      
      if (rejected && rejected.status === 'rejected') {
        const error = rejected.reason as RateLimiterRes;
        return {
          allowed: false,
          remainingPoints: error.remainingPoints || 0,
          msBeforeNext: error.msBeforeNext || 0,
          resetAt: new Date(Date.now() + (error.msBeforeNext || 0)),
          reason: this.getRejectionReason(error),
        };
      }

      // Get the most restrictive remaining points
      const fulfilled = checks.filter(check => check.status === 'fulfilled') as Array<{
        status: 'fulfilled';
        value: RateLimiterRes;
      }>;
      
      const minRemaining = Math.min(
        ...fulfilled.map(check => check.value.remainingPoints || 0)
      );

      return {
        allowed: true,
        remainingPoints: minRemaining,
        msBeforeNext: 0,
        resetAt: new Date(),
      };
    } catch (error) {
      // If any limiter rejects, return rate limit exceeded
      if (error instanceof Error && 'remainingPoints' in error) {
        const rateLimitError = error as RateLimiterRes;
        return {
          allowed: false,
          remainingPoints: rateLimitError.remainingPoints || 0,
          msBeforeNext: rateLimitError.msBeforeNext || 0,
          resetAt: new Date(Date.now() + (rateLimitError.msBeforeNext || 0)),
          reason: this.getRejectionReason(rateLimitError),
        };
      }

      // Unknown error - be conservative and reject
      return {
        allowed: false,
        remainingPoints: 0,
        msBeforeNext: 60000, // 1 minute
        resetAt: new Date(Date.now() + 60000),
        reason: 'Rate limit check failed',
      };
    }
  }

  /**
   * Get remaining points for a user
   */
  public async getRemaining(userId: string): Promise<Record<string, number>> {
    const [minute, hour, day, burst] = await Promise.all([
      this.userMinuteLimiter.get(userId),
      this.userHourLimiter.get(userId),
      this.userDayLimiter.get(userId),
      this.burstLimiter.get(userId),
    ]);

    return {
      perMinute: minute ? this.config.perMinute - minute.consumedPoints : this.config.perMinute,
      perHour: hour ? this.config.perHour - hour.consumedPoints : this.config.perHour,
      perDay: day ? this.config.perDay - day.consumedPoints : this.config.perDay,
      burst: burst ? this.config.burst - burst.consumedPoints : this.config.burst,
    };
  }

  /**
   * Reset limits for a user (admin function)
   */
  public async resetUserLimits(userId: string): Promise<void> {
    await Promise.all([
      this.userMinuteLimiter.delete(userId),
      this.userHourLimiter.delete(userId),
      this.userDayLimiter.delete(userId),
      this.burstLimiter.delete(userId),
    ]);
  }

  /**
   * Get human-readable rejection reason
   */
  private getRejectionReason(error: RateLimiterRes): string {
    const waitTime = Math.ceil((error.msBeforeNext || 0) / 1000);
    
    if (waitTime < 60) {
      return `Rate limit exceeded. Please wait ${waitTime} seconds.`;
    } else if (waitTime < 3600) {
      const minutes = Math.ceil(waitTime / 60);
      return `Rate limit exceeded. Please wait ${minutes} minute${minutes > 1 ? 's' : ''}.`;
    } else {
      const hours = Math.ceil(waitTime / 3600);
      return `Daily rate limit exceeded. Please wait ${hours} hour${hours > 1 ? 's' : ''}.`;
    }
  }

  /**
   * Middleware for Express/Next.js API routes
   */
  public middleware() {
    return async (req: any, res: any, next: any) => {
      // Extract user ID from request (assumes authenticated)
      const userId = req.user?.id || req.ip || 'anonymous';
      
      // Check rate limit
      const result = await this.checkLimit(userId);
      
      // Add headers
      res.setHeader('X-RateLimit-Limit', this.config.perMinute);
      res.setHeader('X-RateLimit-Remaining', result.remainingPoints);
      res.setHeader('X-RateLimit-Reset', result.resetAt.toISOString());
      
      if (!result.allowed) {
        res.setHeader('Retry-After', Math.ceil(result.msBeforeNext / 1000));
        return res.status(429).json({
          error: 'Too Many Requests',
          message: result.reason,
          retryAfter: result.msBeforeNext,
        });
      }
      
      next();
    };
  }

  /**
   * Calculate weight based on request complexity
   */
  public calculateWeight(options: {
    maxTokens?: number;
    isStreaming?: boolean;
    hasSystemPrompt?: boolean;
  }): number {
    let weight = 1;
    
    // Higher token counts consume more points
    if (options.maxTokens) {
      if (options.maxTokens > 2000) weight += 1;
      if (options.maxTokens > 4000) weight += 1;
    }
    
    // Streaming requests consume more resources
    if (options.isStreaming) {
      weight += 0.5;
    }
    
    // Complex prompts with system instructions
    if (options.hasSystemPrompt) {
      weight += 0.5;
    }
    
    return Math.ceil(weight);
  }

  /**
   * Get rate limit status for monitoring
   */
  public async getStatus(): Promise<{
    config: RateLimitConfig;
    globalUsage: number;
    activeUsers: number;
  }> {
    const global = await this.globalMinuteLimiter.get('global');
    
    return {
      config: this.config,
      globalUsage: global ? global.consumedPoints : 0,
      activeUsers: 0, // Would need to track this separately
    };
  }
}

/**
 * Decorator for rate-limited methods
 */
export function RateLimited(weight: number = 1) {
  return function (target: any, propertyName: string, descriptor: PropertyDescriptor) {
    const method = descriptor.value;
    
    descriptor.value = async function (...args: any[]) {
      const limiter = AIRateLimiter.getInstance();
      
      // Try to extract user ID from context or arguments
      const userId = args[0]?.userId || args[0]?.context?.user?.id || 'system';
      
      const result = await limiter.checkLimit(userId, weight);
      
      if (!result.allowed) {
        throw new Error(result.reason || 'Rate limit exceeded');
      }
      
      return method.apply(this, args);
    };
    
    return descriptor;
  };
}

// Export singleton instance getter
export const getAIRateLimiter = () => AIRateLimiter.getInstance();