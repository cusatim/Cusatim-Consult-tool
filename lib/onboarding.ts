/**
 * Onboarding utility functions for user routing and status checking
 */

import { prisma } from './prisma'

/**
 * Check if a user has completed onboarding
 */
export async function hasCompletedOnboarding(userId: string): Promise<boolean> {
  try {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { 
        onboardingCompleted: true,
        firstTimeUser: true 
      }
    })

    return user?.onboardingCompleted ?? false
  } catch (error) {
    console.error('Error checking onboarding status:', error)
    return false
  }
}

/**
 * Get the correct redirect URL based on user's onboarding status
 */
export async function getRedirectUrl(userId: string): Promise<string> {
  const completed = await hasCompletedOnboarding(userId)
  return completed ? '/dashboard' : '/onboarding'
}

/**
 * Mark user's onboarding as completed
 */
export async function markOnboardingComplete(userId: string): Promise<void> {
  try {
    await prisma.user.update({
      where: { id: userId },
      data: {
        onboardingCompleted: true,
        firstTimeUser: false
      }
    })
  } catch (error) {
    console.error('Error marking onboarding complete:', error)
    throw error
  }
}