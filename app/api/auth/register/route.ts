import { NextRequest, NextResponse } from 'next/server'
import { createUserWithPassword, logAuditEvent } from '@/lib/auth'
import { z } from 'zod'
import { authRateLimiter, rateLimitMiddleware } from '@/lib/rate-limiter'
import { UserValidation } from '@/lib/validation'

// Use comprehensive validation schema from validation.ts
const registerSchema = UserValidation.register

export async function POST(request: NextRequest) {
  try {
    // Get client IP for rate limiting
    const ip = request.headers.get('x-forwarded-for')?.split(',')[0] || 
               request.headers.get('x-real-ip') || 
               'unknown'
    
    // Apply rate limiting
    const rateLimitResult = await rateLimitMiddleware(ip, 'auth_register', authRateLimiter)
    
    if (!rateLimitResult.success) {
      // Log failed attempt due to rate limiting
      await logAuditEvent({
        userId: 'anonymous',
        action: 'register_rate_limited',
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
    const validatedData = registerSchema.parse(body)
    const { email, password, name } = validatedData

    // Check if user already exists
    const { prisma } = await import('@/lib/prisma')
    const existingUser = await prisma.user.findUnique({
      where: { email }
    })

    if (existingUser) {
      // Log failed registration attempt
      await logAuditEvent({
        userId: 'anonymous',
        action: 'register_duplicate_email',
        resource: 'auth',
        ip,
        userAgent: request.headers.get('user-agent') || undefined,
        timestamp: new Date(),
        success: false,
        error: 'User already exists',
        metadata: { email }
      })
      
      // Show specific error in development, generic in production to prevent email enumeration
      const message = process.env.NODE_ENV === 'development'
        ? `User with email ${email} already exists`
        : 'Registration failed. Please check your information and try again.'
      
      return NextResponse.json(
        { error: message },
        { status: 400 }
      )
    }

    // Create user with hashed password
    const user = await createUserWithPassword(email, password, name)
    
    // Log successful registration
    await logAuditEvent({
      userId: user.id,
      action: 'register_success',
      resource: 'auth',
      resourceId: user.id,
      ip,
      userAgent: request.headers.get('user-agent') || undefined,
      timestamp: new Date(),
      success: true,
      metadata: { email }
    })

    // Return user without password
    return NextResponse.json({
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        image: user.image,
      },
      message: 'User created successfully'
    })

  } catch (error) {
    console.error('Registration error:', error)
    
    // Get IP for audit logging
    const ip = request.headers.get('x-forwarded-for')?.split(',')[0] || 
               request.headers.get('x-real-ip') || 
               'unknown'
    
    // Log failed registration
    await logAuditEvent({
      userId: 'anonymous',
      action: 'register_error',
      resource: 'auth',
      ip,
      userAgent: request.headers.get('user-agent') || undefined,
      timestamp: new Date(),
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error'
    })

    if (error instanceof z.ZodError) {
      // Don't expose detailed validation errors in production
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