'use client'

import { useRouter } from 'next/navigation'
import { RunOfShowBuilder } from '@/features/run-of-show/components/RunOfShowBuilder'

/**
 * @component RunOfShowCreateClient
 * @purpose Client-side wrapper for Run of Show creation flow with navigation and callback handling
 * @context Entry point for Run of Show creation from dashboard
 * @dependencies RunOfShowBuilder component, router for navigation
 * @performance Delegates all business logic to feature component
 */
export function RunOfShowCreateClient() {
  const router = useRouter()
  
  const handleBack = () => {
    router.push('/dashboard')
  }
  
  // Simple implementation - the RunOfShowBuilder component handles all business logic
  // including document saving and sharing through internal mechanisms
  return <RunOfShowBuilder onBack={handleBack} />
}