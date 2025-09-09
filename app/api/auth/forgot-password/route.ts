import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { randomBytes } from 'crypto'
import { z } from 'zod'
import { authRateLimiter, rateLimitMiddleware } from '@/lib/rate-limiter'
import { logAuditEvent } from '@/lib/auth'
import { getEmailService } from '@/lib/services/email.service'

const forgotPasswordSchema = z.object({
  email: z.string().email('Invalid email address'),
})

export async function POST(request: NextRequest) {
  try {
    // Get client IP for rate limiting and audit logging
    const ip = request.headers.get('x-forwarded-for')?.split(',')[0] || 
               request.headers.get('x-real-ip') || 
               'unknown'
    
    // Apply rate limiting - stricter for password reset
    const rateLimitResult = await rateLimitMiddleware(ip, 'auth_forgot_password', authRateLimiter)
    
    if (!rateLimitResult.success) {
      // Log rate limit exceeded
      await logAuditEvent({
        userId: 'anonymous',
        action: 'forgot_password_rate_limited',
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
    const validatedData = forgotPasswordSchema.parse(body)
    const { email } = validatedData

    // Check if user exists
    const user = await prisma.user.findUnique({
      where: { email }
    })

    // Always return success to prevent email enumeration attacks
    const successResponse = NextResponse.json({
      message: 'If an account with that email exists, we\'ve sent a password reset link.'
    })

    if (!user) {
      // Log attempt for non-existent user (potential enumeration attempt)
      await logAuditEvent({
        userId: 'anonymous',
        action: 'forgot_password_nonexistent',
        resource: 'auth',
        ip,
        userAgent: request.headers.get('user-agent') || undefined,
        timestamp: new Date(),
        success: false,
        error: 'User not found',
        metadata: { email }
      })
      
      // Return success even if user doesn't exist to prevent email enumeration
      return successResponse
    }

    // Generate reset token
    const resetToken = randomBytes(32).toString('hex')
    const resetTokenExpiry = new Date(Date.now() + 3600000) // 1 hour from now

    // Clean up any existing tokens for this email
    await prisma.verificationToken.deleteMany({
      where: { identifier: email }
    })

    // Save reset token to database using VerificationToken table
    await prisma.verificationToken.create({
      data: {
        identifier: email,
        token: resetToken,
        expires: resetTokenExpiry,
      }
    })

    // Generate the reset URL
    const resetUrl = `${request.nextUrl.origin}/auth/new-password?token=${resetToken}&email=${encodeURIComponent(email)}`
    
    // Send password reset email using the email service
    const emailService = getEmailService()
    
    await emailService.sendPasswordResetEmail({
      email: user.email,
      userName: user.name || undefined,
      resetUrl,
      expiresIn: '1 hour',
      ipAddress: ip,
      userAgent: request.headers.get('user-agent') || undefined,
    })
    
    // Log successful password reset request
    await logAuditEvent({
      userId: user.id,
      action: 'forgot_password_success',
      resource: 'auth',
      resourceId: user.id,
      ip,
      userAgent: request.headers.get('user-agent') || undefined,
      timestamp: new Date(),
      success: true,
      metadata: { email }
    })

    return successResponse

  } catch (error) {
    console.error('Forgot password error:', error)
    
    // Get IP for audit logging
    const ip = request.headers.get('x-forwarded-for')?.split(',')[0] || 
               request.headers.get('x-real-ip') || 
               'unknown'
    
    // Log error
    await logAuditEvent({
      userId: 'anonymous',
      action: 'forgot_password_error',
      resource: 'auth',
      ip,
      userAgent: request.headers.get('user-agent') || undefined,
      timestamp: new Date(),
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error'
    })

    if (error instanceof z.ZodError) {
      // Show detailed errors in development, generic in production
      const message = process.env.NODE_ENV === 'development' 
        ? `Invalid input: ${error.errors.map(e => e.message).join(', ')}`
        : 'Invalid request. Please check your input and try again.'
      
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