'use client'

import { useState, useEffect, useCallback } from 'react'
import { ProfileApi } from '../api/ProfileApi'
import type { UserProfile, ProfileState } from '../types'

export const useProfile = () => {
  const [state, setState] = useState<ProfileState>({
    profile: null,
    isLoading: true,
    error: null
  })

  const fetchProfile = useCallback(async () => {
    setState(prev => ({ ...prev, isLoading: true, error: null }))
    
    try {
      const profile = await ProfileApi.getProfile()
      setState({
        profile,
        isLoading: false,
        error: null
      })
    } catch (error) {
      setState({
        profile: null,
        isLoading: false,
        error: error instanceof Error ? error.message : 'Failed to load profile'
      })
    }
  }, [])

  const updateProfile = useCallback((updatedProfile: UserProfile) => {
    setState(prev => ({
      ...prev,
      profile: updatedProfile
    }))
  }, [])

  const refetch = useCallback(() => {
    fetchProfile()
  }, [fetchProfile])

  useEffect(() => {
    fetchProfile()
  }, [fetchProfile])

  return {
    profile: state.profile,
    isLoading: state.isLoading,
    error: state.error,
    updateProfile,
    refetch
  }
}