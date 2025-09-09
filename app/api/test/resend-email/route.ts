import { NextRequest, NextResponse } from 'next/server';
import { Resend } from 'resend';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { email = 'ron@cusatim.com' } = body;
    
    // Initialize Resend with the API key
    const resendApiKey = process.env.RESEND_API_KEY;
    
    if (!resendApiKey) {
      return NextResponse.json({
        success: false,
        error: 'RESEND_API_KEY not configured'
      }, { status: 500 });
    }
    
    console.log('🚀 Initializing Resend with API key:', resendApiKey.substring(0, 10) + '...');
    const resend = new Resend(resendApiKey);
    
    // Prepare email
    const emailData = {
      from: 'Playbook Builder <onboarding@resend.dev>',
      to: email,
      subject: 'Test Email - Password Reset',
      html: `
        <h1>Test Password Reset Email</h1>
        <p>This is a test email sent directly via Resend API to verify email delivery.</p>
        <p>If you received this email, the Resend integration is working correctly!</p>
        <p>Sent to: ${email}</p>
        <p>Timestamp: ${new Date().toISOString()}</p>
      `,
      text: `Test Password Reset Email\n\nThis is a test email sent directly via Resend API.\nSent to: ${email}\nTimestamp: ${new Date().toISOString()}`
    };
    
    console.log('📧 Sending email to:', email);
    console.log('📧 Email data:', JSON.stringify(emailData, null, 2));
    
    // Send email
    const response = await resend.emails.send(emailData);
    
    console.log('✅ Resend API Response:', JSON.stringify(response, null, 2));
    
    if (response.error) {
      console.error('❌ Resend API Error:', response.error);
      return NextResponse.json({
        success: false,
        error: response.error.message || 'Failed to send email',
        details: response.error
      }, { status: 400 });
    }
    
    return NextResponse.json({
      success: true,
      message: `Email sent successfully to ${email}`,
      emailId: response.data?.id,
      response: response.data
    });
    
  } catch (error) {
    console.error('❌ Error in test resend endpoint:', error);
    return NextResponse.json({
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
      stack: error instanceof Error ? error.stack : undefined
    }, { status: 500 });
  }
}

export async function GET() {
  return NextResponse.json({
    message: 'POST to this endpoint with { "email": "your-email@example.com" } to test Resend email delivery'
  });
}