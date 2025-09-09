'use client'

import { useRouter } from 'next/navigation'
import PlaybookCreator from '@/features/playbook-creation/components/PlaybookCreator'

/**
 * @component PlaybookCreateClient
 * @purpose Client-side wrapper for playbook creation flow with template support and Apollo GraphQL
 * @context Entry point for playbook creation after template selection in Phase 0
 * @dependencies PlaybookCreator component, router for navigation, global Apollo Provider from root layout
 * @performance Uses global Apollo Provider context from root layout for GraphQL operations
 */
export function PlaybookCreateClient() {
  const router = useRouter()
  
  const handleBack = () => {
    router.push('/dashboard')
  }
  
  return <PlaybookCreator onBack={handleBack} />
}