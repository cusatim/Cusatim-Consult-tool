/**
 * Session Synchronization Service
 * Ensures JWT tokens stay in sync with database state
 * Prevents redirect loops by maintaining consistency
 */

import { getToken } from 'next-auth/jwt'
import { NextRequest } from 'next/server'
import { prisma } from './prisma'

export interface UserSyncData {
  onboardingCompleted: boolean
  firstTimeUser: boolean
  lastSyncTime: number
}

// In-memory sync cache to prevent excessive DB queries
const syncCache = new Map<string, { data: UserSyncData; expires: number }>()
const CACHE_TTL = 30 * 1000 // 30 seconds

/**
 * Check if token needs refresh based on database state
 * Used by middleware to detect stale token data
 */
export async function requiresTokenSync(
  request: NextRequest, 
  token: any
): Promise<boolean> {
  if (!token?.id) return false

  const cacheKey = `sync:${token.id}`
  const cached = syncCache.get(cacheKey)
  
  // Use cache if still valid
  if (cached && Date.now() < cached.expires) {
    return (
      cached.data.onboardingCompleted !== token.onboardingCompleted ||
      cached.data.firstTimeUser !== token.firstTimeUser
    )
  }

  try {
    // Query database for current state
    const dbUser = await prisma.user.findUnique({
      where: { id: token.id },
      select: { 
        onboardingCompleted: true, 
        firstTimeUser: true,
        updatedAt: true
      }
    })

    if (!dbUser) return false

    const syncData: UserSyncData = {
      onboardingCompleted: dbUser.onboardingCompleted,
      firstTimeUser: dbUser.firstTimeUser,
      lastSyncTime: dbUser.updatedAt.getTime()
    }

    // Cache the result
    syncCache.set(cacheKey, {
      data: syncData,
      expires: Date.now() + CACHE_TTL
    })

    // Compare with token data
    return (
      syncData.onboardingCompleted !== token.onboardingCompleted ||
      syncData.firstTimeUser !== token.firstTimeUser
    )
  } catch (error) {
    console.error('Token sync check failed:', error)
    return false
  }
}

/**
 * Get fresh user data from database for token refresh
 */
export async function getFreshUserData(userId: string): Promise<UserSyncData | null> {
  try {
    const dbUser = await prisma.user.findUnique({
      where: { id: userId },
      select: { 
        onboardingCompleted: true, 
        firstTimeUser: true,
        updatedAt: true
      }
    })

    if (!dbUser) return null

    return {
      onboardingCompleted: dbUser.onboardingCompleted,
      firstTimeUser: dbUser.firstTimeUser,
      lastSyncTime: dbUser.updatedAt.getTime()
    }
  } catch (error) {
    console.error('Failed to get fresh user data:', error)
    return null
  }
}

/**
 * Force token refresh by setting appropriate cookies
 * Used after database updates that affect routing
 */
export function triggerTokenRefresh(): {
  name: string
  value: string
  options: any
} {
  return {
    name: 'session-update-required',
    value: 'true',
    options: {
      httpOnly: false,
      maxAge: 30, // 30 seconds - short lived
      sameSite: 'lax' as const,
      secure: process.env.NODE_ENV === 'production'
    }
  }
}

/**
 * Clear sync cache for a user (after updates)
 */
export function clearSyncCache(userId: string): void {
  const cacheKey = `sync:${userId}`
  syncCache.delete(cacheKey)
}

/**
 * Periodic cache cleanup
 */
if (typeof global !== 'undefined' && !global.syncCacheCleanup) {
  global.syncCacheCleanup = setInterval(() => {
    const now = Date.now()
    for (const [key, entry] of syncCache.entries()) {
      if (now > entry.expires) {
        syncCache.delete(key)
      }
    }
  }, 60 * 1000) // Cleanup every minute
}