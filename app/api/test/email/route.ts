import { NextRequest, NextResponse } from 'next/server';
import { getEmailService } from '@/lib/services/email.service';

/**
 * Test endpoint for email service configuration
 * GET /api/test/email - Check email service status
 * POST /api/test/email - Send a test email
 */

export async function GET() {
  try {
    const emailService = getEmailService();
    const status = emailService.getStatus();
    const testResult = await emailService.testConfiguration();
    
    return NextResponse.json({
      status,
      test: testResult,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    return NextResponse.json(
      { 
        error: 'Failed to get email service status',
        details: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { email } = body;
    
    if (!email) {
      return NextResponse.json(
        { error: 'Email address is required' },
        { status: 400 }
      );
    }
    
    const emailService = getEmailService();
    
    // Send a test password reset email
    const result = await emailService.sendPasswordResetEmail({
      email,
      userName: 'Test User',
      resetUrl: `${request.nextUrl.origin}/auth/new-password?token=test-token&email=${encodeURIComponent(email)}`,
      expiresIn: '1 hour',
      ipAddress: request.headers.get('x-forwarded-for')?.split(',')[0] || 'unknown',
      userAgent: request.headers.get('user-agent') || undefined,
    });
    
    return NextResponse.json({
      success: result.success,
      emailId: result.id,
      message: result.success 
        ? 'Test email sent successfully (check console in development mode)'
        : result.error || 'Failed to send test email',
    });
  } catch (error) {
    return NextResponse.json(
      { 
        error: 'Failed to send test email',
        details: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    );
  }
}