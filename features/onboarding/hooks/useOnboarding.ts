// Simplified onboarding hook for state management
// Handles form state, validation, and API calls

import { useState, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import { useSession } from 'next-auth/react'
import { onboardingService } from '../api/onboarding'
import type { OnboardingFormData, OnboardingErrors, OnboardingState } from '../types'

interface UseOnboardingReturn {
  // Form state
  formData: OnboardingFormData
  setFormData: (data: Partial<OnboardingFormData>) => void
  
  // Validation
  errors: OnboardingErrors
  validateForm: () => boolean
  
  // API state
  state: OnboardingState
  
  // Actions
  handleSubmit: () => Promise<void>
  reset: () => void
}

const initialFormData: OnboardingFormData = {
  industry: '',
  role: '',
  organizationSize: 'startup',
  techComfortLevel: 5
}

const initialState: OnboardingState = {
  isLoading: false,
  error: null,
  isComplete: false
}

export function useOnboarding(): UseOnboardingReturn {
  const router = useRouter()
  const { update: updateSession } = useSession()
  const [formData, setFormDataState] = useState<OnboardingFormData>(initialFormData)
  const [errors, setErrors] = useState<OnboardingErrors>({})
  const [state, setState] = useState<OnboardingState>(initialState)

  const setFormData = useCallback((data: Partial<OnboardingFormData>) => {
    setFormDataState(prev => ({ ...prev, ...data }))
    // Clear related errors when field is updated
    if (data.industry !== undefined) setErrors(prev => ({ ...prev, industry: undefined }))
    if (data.role !== undefined) setErrors(prev => ({ ...prev, role: undefined }))
    if (data.organizationSize !== undefined) setErrors(prev => ({ ...prev, organizationSize: undefined }))
    if (data.techComfortLevel !== undefined) setErrors(prev => ({ ...prev, techComfortLevel: undefined }))
  }, [])

  const validateForm = useCallback((): boolean => {
    const newErrors: OnboardingErrors = {}

    // Validate required fields
    if (!formData.industry.trim()) {
      newErrors.industry = 'Please select your industry'
    }

    if (!formData.role.trim()) {
      newErrors.role = 'Please select your role'  
    }

    if (!formData.organizationSize) {
      newErrors.organizationSize = 'Please select your organization size'
    }

    // Validate tech comfort level range
    if (formData.techComfortLevel < 1 || formData.techComfortLevel > 10) {
      newErrors.techComfortLevel = 'Please select a tech comfort level between 1 and 10'
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }, [formData])

  const handleSubmit = useCallback(async () => {
    // Validate form
    if (!validateForm()) {
      return
    }

    setState(prev => ({ ...prev, isLoading: true, error: null }))

    try {
      const response = await onboardingService.completeOnboarding(formData)

      if (response.success) {
        setState(prev => ({ 
          ...prev, 
          isLoading: false, 
          isComplete: true,
          error: null 
        }))

        // Trigger session update to refresh JWT token with new onboarding status
        // This ensures the middleware has the correct state
        if (updateSession) {
          await updateSession()
        }

        // Small delay to ensure session update propagates
        setTimeout(() => {
          // Redirect to dashboard after successful completion
          router.push('/dashboard')
        }, 100)
      } else {
        setState(prev => ({ 
          ...prev, 
          isLoading: false, 
          error: response.error || 'Failed to complete onboarding'
        }))
      }
    } catch (error) {
      setState(prev => ({ 
        ...prev, 
        isLoading: false, 
        error: error instanceof Error ? error.message : 'An unexpected error occurred'
      }))
    }
  }, [formData, validateForm, router])

  const reset = useCallback(() => {
    setFormDataState(initialFormData)
    setErrors({})
    setState(initialState)
  }, [])

  return {
    formData,
    setFormData,
    errors,
    validateForm,
    state,
    handleSubmit,
    reset
  }
}