/**
 * Client-side session synchronization hook
 * Handles token refresh triggers and session updates
 */

'use client'

import { useSession } from 'next-auth/react'
import { useEffect, useCallback } from 'react'
import { useRouter } from 'next/navigation'

interface UseSessionSyncOptions {
  /**
   * Whether to automatically redirect after session updates
   * Useful for onboarding completion flow
   */
  autoRedirect?: boolean
  
  /**
   * Custom redirect path after session sync
   */
  redirectPath?: string
  
  /**
   * Callback fired when session is refreshed
   */
  onSessionRefresh?: (newSession: any) => void
}

/**
 * Hook to manage session synchronization with automatic token refresh
 * 
 * Usage:
 * ```ts
 * // In onboarding completion flow
 * const { triggerRefresh } = useSessionSync({
 *   autoRedirect: true,
 *   redirectPath: '/dashboard'
 * })
 * 
 * // After API call that updates user state
 * await completeOnboarding()
 * triggerRefresh() // Forces session refresh and redirect
 * ```
 */
export function useSessionSync(options: UseSessionSyncOptions = {}) {
  const { data: session, update: updateSession, status } = useSession()
  const router = useRouter()
  
  /**
   * Force session refresh and handle redirect
   */
  const triggerRefresh = useCallback(async () => {
    try {
      // Update the session to get latest token data
      const newSession = await updateSession()
      
      if (options.onSessionRefresh) {
        options.onSessionRefresh(newSession)
      }
      
      // Auto redirect if configured
      if (options.autoRedirect) {
        const redirectTo = options.redirectPath || '/dashboard'
        
        // Small delay to ensure middleware processes the updated token
        setTimeout(() => {
          router.push(redirectTo)
          router.refresh() // Force a full page refresh to ensure middleware runs
        }, 100)
      }
      
      return newSession
    } catch (error) {
      console.error('Failed to refresh session:', error)
      return null
    }
  }, [updateSession, router, options])
  
  /**
   * Watch for session refresh cookie and automatically trigger refresh
   */
  useEffect(() => {
    const checkForRefreshFlag = () => {
      // Check if session-update-required cookie is set
      if (typeof document !== 'undefined' && 
          document.cookie.includes('session-update-required=true')) {
        console.log('🔄 Session refresh flag detected, updating session...')
        triggerRefresh()
      }
    }
    
    // Check immediately and set up interval
    checkForRefreshFlag()
    const interval = setInterval(checkForRefreshFlag, 1000) // Check every second
    
    return () => clearInterval(interval)
  }, [triggerRefresh])
  
  /**
   * Get current onboarding status from session
   */
  const getOnboardingStatus = useCallback(() => {
    if (status !== 'authenticated' || !session?.user) {
      return { isLoading: true, onboardingCompleted: false, firstTimeUser: true }
    }
    
    // TypeScript might not know about these properties, so we access them safely
    const userToken = session as any
    
    return {
      isLoading: false,
      onboardingCompleted: Boolean(userToken.onboardingCompleted),
      firstTimeUser: Boolean(userToken.firstTimeUser),
    }
  }, [session, status])
  
  /**
   * Check if user should be redirected for onboarding
   */
  const shouldRedirectToOnboarding = useCallback(() => {
    const { isLoading, onboardingCompleted } = getOnboardingStatus()
    return !isLoading && !onboardingCompleted
  }, [getOnboardingStatus])
  
  /**
   * Check if user should be redirected to dashboard
   */
  const shouldRedirectToDashboard = useCallback(() => {
    const { isLoading, onboardingCompleted } = getOnboardingStatus()
    return !isLoading && onboardingCompleted
  }, [getOnboardingStatus])
  
  return {
    session,
    status,
    triggerRefresh,
    getOnboardingStatus,
    shouldRedirectToOnboarding,
    shouldRedirectToDashboard,
    isLoading: status === 'loading'
  }
}

/**
 * Simplified hook for onboarding completion flows
 */
export function useOnboardingCompletion() {
  const { triggerRefresh } = useSessionSync({
    autoRedirect: true,
    redirectPath: '/dashboard'
  })
  
  /**
   * Call this after successful onboarding API completion
   */
  const completeOnboarding = useCallback(async () => {
    // Give the API a moment to set the cookie flag
    setTimeout(() => {
      triggerRefresh()
    }, 100)
  }, [triggerRefresh])
  
  return { completeOnboarding }
}