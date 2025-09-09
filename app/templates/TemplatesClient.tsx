'use client'

import { useRouter } from 'next/navigation'
import { useState, useEffect } from 'react'
import TemplateSelection from '@/features/playbook-creation/components/TemplateSelection'
import type { SimpleUserProfile } from '@/features/onboarding/types'
import type { PlaybookTemplate } from '@/features/playbook-creation/data/templates'

interface TemplatesClientProps {
  userProfile: SimpleUserProfile | null
  initialFilters: { [key: string]: string | string[] | undefined }
}

/**
 * @component TemplatesClient
 * @purpose Client-side template browser with filtering and selection for playbook creation
 * @context Used in /templates route to display personalized template recommendations
 * @dependencies TemplateSelection component, Next.js router, user profile data
 * @performance Client-side filtering and navigation, immediate template selection
 */
export function TemplatesClient({ userProfile, initialFilters }: TemplatesClientProps) {
  const router = useRouter()

  const handleTemplateSelect = (template: PlaybookTemplate) => {
    // Navigate to playbook creation with selected template
    router.push(`/playbook/create?template=${template.id}`)
  }

  // Convert search params to filter object
  const filters = {
    industry: typeof initialFilters.industry === 'string' ? initialFilters.industry : undefined,
    role: typeof initialFilters.role === 'string' ? initialFilters.role : undefined,
    organizationSize: typeof initialFilters.organizationSize === 'string' ? initialFilters.organizationSize : undefined,
    template: typeof initialFilters.template === 'string' ? initialFilters.template : undefined,
  }

  return (
    <TemplateSelection
      userProfile={userProfile}
      onTemplateSelect={handleTemplateSelect}
      initialFilters={filters}
    />
  )
}