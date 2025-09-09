// Import polyfills first to fix 'self is not defined' error
import '@/lib/polyfills.js'
import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { hashPassword, logAuditEvent } from '@/lib/auth'
import { z } from 'zod'
import { authRateLimiter, rateLimitMiddleware } from '@/lib/rate-limiter'
import { UserValidation } from '@/lib/validation'

// Use the password validation from validation.ts for consistency
const newPasswordSchema = z.object({
  token: z.string().min(1, 'Token is required'),
  email: z.string().email('Invalid email address'),
  password: UserValidation.register.shape.password, // Use the same validation as registration
})

export async function POST(request: NextRequest) {
  try {
    // Get client IP for rate limiting and audit logging
    const ip = request.headers.get('x-forwarded-for')?.split(',')[0] || 
               request.headers.get('x-real-ip') || 
               'unknown'
    
    // Apply rate limiting
    const rateLimitResult = await rateLimitMiddleware(ip, 'auth_reset_password', authRateLimiter)
    
    if (!rateLimitResult.success) {
      // Log rate limit exceeded
      await logAuditEvent({
        userId: 'anonymous',
        action: 'reset_password_rate_limited',
        resource: 'auth',
        ip,
        userAgent: request.headers.get('user-agent') || undefined,
        timestamp: new Date(),
        success: false,
        error: rateLimitResult.error
      })
      
      return NextResponse.json(
        { error: rateLimitResult.error },
        { 
          status: 429,
          headers: rateLimitResult.headers
        }
      )
    }
    
    const body = await request.json()
    
    // Validate input
    const validatedData = newPasswordSchema.parse(body)
    const { token, email, password } = validatedData

    // Verify the reset token
    const verificationToken = await prisma.verificationToken.findUnique({
      where: {
        token: token
      }
    })

    if (!verificationToken) {
      // Log failed attempt with invalid token
      await logAuditEvent({
        userId: 'anonymous',
        action: 'reset_password_invalid_token',
        resource: 'auth',
        ip,
        userAgent: request.headers.get('user-agent') || undefined,
        timestamp: new Date(),
        success: false,
        error: 'Invalid token',
        metadata: { email }
      })
      
      return NextResponse.json(
        { error: 'Invalid or expired reset token' },
        { status: 400 }
      )
    }

    // Check if token matches the email
    if (verificationToken.identifier !== email) {
      // Log suspicious activity - token/email mismatch
      await logAuditEvent({
        userId: 'anonymous',
        action: 'reset_password_token_mismatch',
        resource: 'auth',
        ip,
        userAgent: request.headers.get('user-agent') || undefined,
        timestamp: new Date(),
        success: false,
        error: 'Token email mismatch',
        metadata: { email, tokenIdentifier: verificationToken.identifier }
      })
      
      return NextResponse.json(
        { error: 'Invalid reset token' },
        { status: 400 }
      )
    }

    // Check if token has expired
    if (new Date() > verificationToken.expires) {
      // Delete expired token
      await prisma.verificationToken.delete({
        where: { token }
      })
      
      // Log expired token attempt
      await logAuditEvent({
        userId: 'anonymous',
        action: 'reset_password_token_expired',
        resource: 'auth',
        ip,
        userAgent: request.headers.get('user-agent') || undefined,
        timestamp: new Date(),
        success: false,
        error: 'Token expired',
        metadata: { email }
      })
      
      return NextResponse.json(
        { error: 'Reset token has expired' },
        { status: 400 }
      )
    }

    // Get the user
    const user = await prisma.user.findUnique({
      where: { email }
    })

    if (!user) {
      // Log suspicious activity - valid token but no user
      await logAuditEvent({
        userId: 'anonymous',
        action: 'reset_password_user_not_found',
        resource: 'auth',
        ip,
        userAgent: request.headers.get('user-agent') || undefined,
        timestamp: new Date(),
        success: false,
        error: 'User not found',
        metadata: { email }
      })
      
      // Generic error to prevent user enumeration
      return NextResponse.json(
        { error: 'Password reset failed. Please try again.' },
        { status: 400 }
      )
    }

    // Hash the new password
    const hashedPassword = await hashPassword(password)

    // Update the user's password
    await prisma.user.update({
      where: { id: user.id },
      data: { password: hashedPassword }
    })

    // Delete the used token
    await prisma.verificationToken.delete({
      where: { token }
    })

    // Log the password reset for audit purposes
    await logAuditEvent({
      userId: user.id,
      action: 'password_reset_success',
      resource: 'auth',
      resourceId: user.id,
      ip,
      userAgent: request.headers.get('user-agent') || undefined,
      timestamp: new Date(),
      success: true,
      metadata: { email }
    })

    return NextResponse.json({
      message: 'Password reset successfully'
    })

  } catch (error) {
    console.error('New password error:', error)
    
    // Get IP for audit logging
    const ip = request.headers.get('x-forwarded-for')?.split(',')[0] || 
               request.headers.get('x-real-ip') || 
               'unknown'
    
    // Log error
    await logAuditEvent({
      userId: 'anonymous',
      action: 'reset_password_error',
      resource: 'auth',
      ip,
      userAgent: request.headers.get('user-agent') || undefined,
      timestamp: new Date(),
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error'
    })

    if (error instanceof z.ZodError) {
      // Don't expose detailed validation errors
      const message = process.env.NODE_ENV === 'development' 
        ? `Invalid input: ${error.errors.map(e => e.message).join(', ')}`
        : 'Invalid input. Please check your information and try again.'
      
      return NextResponse.json(
        { error: message },
        { status: 400 }
      )
    }

    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

// Force dynamic rendering to prevent static analysis issues during build
export const dynamic = 'force-dynamic'