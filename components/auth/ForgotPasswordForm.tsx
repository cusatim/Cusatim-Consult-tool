/**
 * @fileoverview ForgotPasswordForm - Password reset request component with email validation
 * @module components/auth/ForgotPasswordForm
 * @version 1.0.0
 * @since 2024-09-06
 */

'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Label } from '@/components/ui/label'
import { CheckCircle } from 'lucide-react'

/**
 * @component ForgotPasswordForm
 * @purpose Handles password reset requests with email-based token generation
 * @context Used in `/app/auth/forgot-password` page for password recovery flow
 * @dependencies React state, UI components, forgot-password API endpoint
 * @performance Target: <100ms form interaction, <2s API response
 * @security Email enumeration protection, rate limiting, token expiration (1 hour)
 * @features
 * - Email address validation and submission
 * - Rate limiting protection with clear error messages
 * - Success confirmation without revealing user existence
 * - Development mode: Password reset link logged to console
 * - Production mode: Email would be sent via email service
 * @apiEndpoints
 * - POST /api/auth/forgot-password - Generate and store reset token
 * @flow
 * 1. User enters email address
 * 2. System validates email format
 * 3. If user exists, generates secure reset token
 * 4. Stores token in VerificationToken table with 1-hour expiry
 * 5. Returns success message regardless of user existence (security)
 * 6. Development: Logs reset URL to console for testing
 * @security
 * - No email enumeration: Always returns success message
 * - Rate limiting: Prevents abuse via IP-based throttling
 * - Secure token generation: 32-byte random hex string
 * - Audit logging: All attempts logged with IP and timestamp
 * @accessibility Email input validation, clear success/error states
 * @responsive Mobile-first design with proper form spacing
 */
export function ForgotPasswordForm() {
  const [email, setEmail] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)
  
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError('')
    
    try {
      const response = await fetch('/api/auth/forgot-password', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email }),
      })
      
      const data = await response.json()
      
      if (response.ok) {
        setSuccess(true)
      } else {
        setError(data.error || 'Failed to send reset email')
      }
    } catch (error) {
      setError('An error occurred. Please try again.')
    } finally {
      setLoading(false)
    }
  }
  
  if (success) {
    return (
      <Card className="w-full max-w-md mx-auto">
        <CardHeader>
          <div className="flex items-center justify-center mb-4">
            <CheckCircle className="w-16 h-16 text-green-500" />
          </div>
          <CardTitle className="text-2xl text-center text-green-600">Email Sent!</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-center text-muted-foreground mb-4">
            We've sent a password reset link to <strong>{email}</strong>
          </p>
          <p className="text-center text-sm text-gray-500">
            Check your email and click the link to reset your password. The link will expire in 1 hour.
          </p>
        </CardContent>
      </Card>
    )
  }
  
  return (
    <Card className="w-full max-w-md mx-auto">
      <CardHeader>
        <CardTitle className="text-2xl text-center">Reset Password</CardTitle>
        <p className="text-center text-muted-foreground">
          Enter your email address and we'll send you a link to reset your password.
        </p>
      </CardHeader>
      <CardContent className="space-y-4">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="email">Email Address</Label>
            <Input
              id="email"
              type="email"
              placeholder="Enter your email address"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>
          {error && <p className="text-red-500 text-sm">{error}</p>}
          <Button type="submit" className="w-full" disabled={loading}>
            {loading ? 'Sending...' : 'Send Reset Link'}
          </Button>
        </form>
      </CardContent>
    </Card>
  )
}