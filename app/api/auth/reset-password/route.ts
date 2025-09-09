import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import crypto from 'crypto'
import { z } from 'zod'

const resetPasswordSchema = z.object({
  email: z.string().email('Invalid email address'),
})

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    
    // Validate input
    const validatedData = resetPasswordSchema.parse(body)
    const { email } = validatedData

    // Check if user exists
    const user = await prisma.user.findUnique({
      where: { email }
    })

    // Always return success to prevent email enumeration
    // But only create token if user exists
    if (user) {
      // Generate reset token
      const resetToken = crypto.randomBytes(32).toString('hex')
      const resetTokenExpiry = new Date(Date.now() + 3600000) // 1 hour from now

      // Store the reset token (we'll use VerificationToken table)
      await prisma.verificationToken.create({
        data: {
          identifier: email,
          token: resetToken,
          expires: resetTokenExpiry,
        }
      })

      // In production, you would send an email here
      // For now, we'll log the reset link
      const resetUrl = `${process.env.NEXTAUTH_URL || 'http://localhost:3001'}/auth/new-password?token=${resetToken}&email=${encodeURIComponent(email)}`
      
      console.log('=================================')
      console.log('Password Reset Link (Development):')
      console.log(resetUrl)
      console.log('=================================')
      
      // TODO: Implement email sending using a service like SendGrid, Resend, or AWS SES
      // Example with a hypothetical email service:
      // await sendEmail({
      //   to: email,
      //   subject: 'Reset Your Password',
      //   html: `
      //     <p>You requested a password reset.</p>
      //     <p>Click the link below to reset your password:</p>
      //     <a href="${resetUrl}">Reset Password</a>
      //     <p>This link will expire in 1 hour.</p>
      //     <p>If you didn't request this, please ignore this email.</p>
      //   `
      // })
    }

    return NextResponse.json({
      message: 'If an account exists with this email, a password reset link has been sent.'
    })

  } catch (error) {
    console.error('Password reset error:', error)

    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Invalid email address' },
        { status: 400 }
      )
    }

    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}