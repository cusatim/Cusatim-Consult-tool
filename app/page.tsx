// Import polyfills first to fix 'self is not defined' error
import '@/lib/polyfills.js'
import { redirect } from 'next/navigation'
import { getServerSession } from 'next-auth/next'
import { authOptions } from '@/lib/auth'

export default async function Home() {
  const session = await getServerSession(authOptions)
  
  // Redirect unauthenticated users to sign-in
  if (!session?.user?.id) {
    redirect('/auth/signin')
  }
  
  // Middleware handles all onboarding routing - just redirect to dashboard
  // This prevents redirect loops by having single source of truth (JWT token)
  redirect('/dashboard')
}

// Force dynamic rendering to prevent static analysis issues during build
export const dynamic = 'force-dynamic'
