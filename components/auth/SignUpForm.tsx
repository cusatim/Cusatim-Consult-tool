/**
 * @fileoverview SignUpForm - User registration component with validation and OAuth integration
 * @module components/auth/SignUpForm
 * @version 1.0.0
 * @since 2024-09-06
 */

'use client'

import { useState } from 'react'
import { signIn } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Label } from '@/components/ui/label'

/**
 * @component SignUpForm
 * @purpose Handles new user registration with form validation and account creation
 * @context Used in `/app/auth/signup` page for user onboarding flow
 * @dependencies React state, NextAuth for auto-signin, API routes for registration
 * @performance Target: <100ms form interaction, <2s registration completion
 * @security Password validation, email enumeration protection, rate limiting
 * @features
 * - Email/password registration with validation
 * - Automatic sign-in after successful registration
 * - Password strength requirements via Zod validation
 * - Success/error state management
 * - Conditional OAuth provider buttons
 * @apiEndpoints
 * - POST /api/auth/register - User account creation
 * - POST /api/auth/signin - Automatic sign-in after registration
 * @validation
 * - Email format validation
 * - Password: min 8 chars, uppercase, lowercase, number, special char
 * - Name: required field with length validation
 * @accessibility Form labels, error announcements, keyboard navigation
 * @responsive Mobile-optimized form layout with proper spacing
 */
export function SignUpForm() {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)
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
      const response = await fetch('/api/auth/register', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          name,
          email,
          password
        }),
      })
      
      const data = await response.json()
      
      if (response.ok) {
        setSuccess(true)
        // Auto sign in after successful registration
        const result = await signIn('credentials', {
          email,
          password,
          redirect: false
        })
        
        if (result?.ok) {
          // New users should go through onboarding first
          router.push('/onboarding')
        }
      } else {
        setError(data.error || 'Registration failed')
      }
    } catch (error) {
      setError('An error occurred. Please try again.')
    } finally {
      setLoading(false)
    }
  }
  
  const handleOAuthSignIn = (provider: 'google' | 'github') => {
    // OAuth users also need onboarding first
    signIn(provider, { callbackUrl: '/onboarding' })
  }
  
  if (success) {
    return (
      <Card className="w-full max-w-md mx-auto">
        <CardHeader>
          <CardTitle className="text-2xl text-center text-green-600">Registration Successful!</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-center text-muted-foreground">
            Your account has been created successfully. You will be redirected to the dashboard.
          </p>
        </CardContent>
      </Card>
    )
  }
  
  return (
    <Card className="w-full max-w-md mx-auto">
      <CardHeader>
        <CardTitle className="text-2xl text-center">Create Account</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="name">Full Name</Label>
            <Input
              id="name"
              type="text"
              placeholder="Full Name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          </div>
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
              placeholder="Password (8+ chars, uppercase, lowercase, number)"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>
          {error && <p className="text-red-500 text-sm">{error}</p>}
          <Button type="submit" className="w-full" disabled={loading}>
            {loading ? 'Creating account...' : 'Create Account'}
          </Button>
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
          Already have an account?{' '}
          <a href="/auth/signin" className="text-primary hover:underline">
            Sign in
          </a>
        </div>
      </CardContent>
    </Card>
  )
}