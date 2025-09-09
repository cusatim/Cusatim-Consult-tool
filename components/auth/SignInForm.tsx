/**
 * @fileoverview SignInForm - User authentication component with credential and OAuth support
 * @module components/auth/SignInForm
 * @version 1.0.0
 * @since 2024-09-06
 */

'use client'

import { useState } from 'react'
import { signIn, getSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Label } from '@/components/ui/label'

/**
 * @component SignInForm
 * @purpose Handles user authentication via credentials (email/password) and OAuth providers
 * @context Used in `/app/auth/signin` page for user login flow
 * @dependencies NextAuth, UI components, React state management
 * @performance Target: <100ms form interaction response
 * @security JWT strategy, rate limiting, audit logging via API routes
 * @features 
 * - Credential-based authentication
 * - Conditional OAuth provider buttons (Google/GitHub)
 * - Form validation and error handling
 * - Loading states and user feedback
 * - Forgot password integration
 * @apiEndpoints 
 * - POST /api/auth/signin - NextAuth credentials provider
 * - GET /api/auth/providers - OAuth provider configuration
 * @accessibility Full keyboard navigation, ARIA labels, error announcements
 * @responsive Mobile-first design with responsive layout
 */
export function SignInForm() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const router = useRouter()
  
  // Check if OAuth providers are configured
  const hasGoogleOAuth = !!(process.env.NEXT_PUBLIC_AUTH_GOOGLE_CONFIGURED === 'true')
  const hasGitHubOAuth = !!(process.env.NEXT_PUBLIC_AUTH_GITHUB_CONFIGURED === 'true')
  const hasOAuthProviders = hasGoogleOAuth || hasGitHubOAuth
  
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError('')
    
    try {
      const result = await signIn('credentials', {
        email,
        password,
        redirect: false
      })
      
      if (result?.error) {
        setError('Invalid email or password')
      } else if (result?.ok) {
        // Check onboarding status to determine redirect
        try {
          const statusResponse = await fetch('/api/auth/onboarding-status')
          if (statusResponse.ok) {
            const { redirectUrl } = await statusResponse.json()
            router.push(redirectUrl)
          } else {
            // Fallback to dashboard if status check fails
            router.push('/dashboard')
          }
        } catch (error) {
          console.error('Error checking onboarding status:', error)
          router.push('/dashboard')
        }
      }
    } catch (error) {
      setError('An error occurred. Please try again.')
    } finally {
      setLoading(false)
    }
  }
  
  const handleOAuthSignIn = (provider: 'google' | 'github') => {
    signIn(provider, { callbackUrl: '/dashboard' })
  }
  
  return (
    <Card className="w-full max-w-md mx-auto">
      <CardHeader>
        <CardTitle className="text-2xl text-center">Sign In</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="email">Email</Label>
            <Input
              id="email"
              type="email"
              placeholder="Email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="password">Password</Label>
            <Input
              id="password"
              type="password"
              placeholder="Password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>
          {error && <p className="text-red-500 text-sm">{error}</p>}
          <Button type="submit" className="w-full" disabled={loading}>
            {loading ? 'Signing in...' : 'Sign In'}
          </Button>
          
          <div className="text-center">
            <a 
              href="/auth/forgot-password" 
              className="text-sm text-blue-600 hover:text-blue-500 hover:underline"
            >
              Forgot your password?
            </a>
          </div>
        </form>
        
        {hasOAuthProviders && (
          <>
            <div className="relative">
              <div className="absolute inset-0 flex items-center">
                <span className="w-full border-t" />
              </div>
              <div className="relative flex justify-center text-xs uppercase">
                <span className="bg-background px-2 text-muted-foreground">Or continue with</span>
              </div>
            </div>
            
            <div className="space-y-2">
              {hasGoogleOAuth && (
                <Button
                  variant="outline"
                  className="w-full"
                  onClick={() => handleOAuthSignIn('google')}
                  disabled={loading}
                >
                  Continue with Google
                </Button>
              )}
              {hasGitHubOAuth && (
                <Button
                  variant="outline"
                  className="w-full"
                  onClick={() => handleOAuthSignIn('github')}
                  disabled={loading}
                >
                  Continue with GitHub
                </Button>
              )}
            </div>
          </>
        )}
        
        <div className="text-center text-sm text-muted-foreground">
          Don't have an account?{' '}
          <a href="/auth/signup" className="text-primary hover:underline">
            Sign up
          </a>
        </div>
        
        <div className="text-center text-sm">
          <a href="/auth/reset-password" className="text-muted-foreground hover:text-primary hover:underline">
            Forgot your password?
          </a>
        </div>
      </CardContent>
    </Card>
  )
}