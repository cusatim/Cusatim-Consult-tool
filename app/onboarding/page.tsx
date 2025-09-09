// Import polyfills first to fix 'self is not defined' error
import '@/lib/polyfills.js'
import { getServerSession } from 'next-auth/next'
import { authOptions } from '@/lib/auth'
import { redirect } from 'next/navigation'
import CompanyOnboarding from '@/features/onboarding/components/CompanyOnboarding'

/**
 * @component OnboardingPage
 * @purpose Server-side protected onboarding page for new user profile collection
 * @context Critical Phase 0 route - first step after registration before dashboard access
 * @dependencies Server-side authentication, middleware routing protection
 * @performance Server-side auth checks prevent unnecessary client renders, <100ms redirect logic
 * 
 * IMPORTANT: This page relies SOLELY on middleware for routing protection.
 * No database queries for onboarding status - JWT token is single source of truth.
 * This prevents redirect loops caused by JWT/DB inconsistencies.
 */
export default async function OnboardingPage() {
  // Server-side authentication check
  const session = await getServerSession(authOptions)
  
  // Redirect if not authenticated
  if (!session?.user?.id) {
    redirect('/auth/signin')
  }
  
  // No onboarding completion check here - handled by middleware
  // The middleware ensures only users who haven't completed onboarding can access this page
  // using the JWT token as the single source of truth (prevents redirect loops)
  
  return (
    <div className="min-h-screen bg-gradient-to-br from-cyan-50 to-blue-50 py-8">
      <CompanyOnboarding />
    </div>
  )
}

// Force dynamic rendering to prevent static analysis issues during build
export const dynamic = 'force-dynamic'
