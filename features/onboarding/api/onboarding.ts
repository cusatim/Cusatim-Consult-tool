/**
 * @fileoverview Onboarding API Service
 * @purpose Handles user profile data collection and onboarding completion for Phase 0 MVP
 * @context Critical service for post-registration user journey and dashboard personalization
 * @performance All methods target <500ms response time with proper error handling
 */

import type { SimpleUserProfile, OnboardingFormData } from '../types'

const API_BASE = '/api'

interface OnboardingResponse {
  success: boolean
  data?: any
  error?: string
}

interface UserProfileResponse extends OnboardingResponse {
  data?: {
    id: string
    userId: string
    industry: string | null
    role: string | null
    organizationSize: string | null
    techComfortLevel: number | null
    createdAt: string
    updatedAt: string
  }
}

class OnboardingService {
  /**
   * @method completeOnboarding
   * @purpose Save user profile data and mark onboarding as complete
   * @param profileData - User profile information (industry, role, orgSize, techLevel)
   * @returns Promise<UserProfileResponse> - Created profile data or error
   * @api POST /api/onboarding/complete
   * @performance Target <500ms response time
   */
  async completeOnboarding(profileData: OnboardingFormData): Promise<UserProfileResponse> {
    try {
      const response = await fetch(`${API_BASE}/onboarding/complete`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(profileData)
      })

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`)
      }

      return await response.json()
    } catch (error) {
      console.error('Error completing onboarding:', error)
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to complete onboarding'
      }
    }
  }

  /**
   * Get current user profile data
   */
  async getUserProfile(): Promise<UserProfileResponse> {
    try {
      const response = await fetch(`${API_BASE}/user/profile`)

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`)
      }

      return await response.json()
    } catch (error) {
      console.error('Error fetching user profile:', error)
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to fetch user profile'
      }
    }
  }

  /**
   * Check if user has completed onboarding
   */
  async getOnboardingStatus(): Promise<{ completed: boolean; firstTimeUser: boolean }> {
    try {
      const response = await fetch(`${API_BASE}/user/onboarding-status`)

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`)
      }

      const data = await response.json()
      return {
        completed: data.onboardingCompleted || false,
        firstTimeUser: data.firstTimeUser !== false // Default to true if not set
      }
    } catch (error) {
      console.error('Error checking onboarding status:', error)
      return {
        completed: false,
        firstTimeUser: true
      }
    }
  }

  /**
   * Update user profile (without completing onboarding)
   */
  async updateProfile(profileData: Partial<SimpleUserProfile>): Promise<OnboardingResponse> {
    try {
      const response = await fetch(`${API_BASE}/user/profile`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(profileData)
      })

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`)
      }

      return await response.json()
    } catch (error) {
      console.error('Error updating profile:', error)
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to update profile'
      }
    }
  }
}

// Export singleton instance
export const onboardingService = new OnboardingService()
export type { OnboardingResponse, UserProfileResponse }