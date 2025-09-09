/**
 * Email Service Infrastructure
 * Provides production-ready email delivery with Resend
 * Includes development mode with console logging
 */

import { Resend } from 'resend';
import { z } from 'zod';
import { logAuditEvent, type AuditLogEntry } from '@/lib/auth';

// Environment configuration schema
const envSchema = z.object({
  RESEND_API_KEY: z.string().optional(),
  EMAIL_FROM_ADDRESS: z.string().email().default('noreply@example.com'),
  EMAIL_FROM_NAME: z.string().default('Playbook Builder'),
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
});

// Email types
export interface EmailOptions {
  to: string | string[];
  subject: string;
  html?: string;
  text?: string;
  replyTo?: string;
  cc?: string | string[];
  bcc?: string | string[];
  tags?: Array<{ name: string; value: string }>;
  headers?: Record<string, string>;
}

export interface PasswordResetEmailData {
  email: string;
  userName?: string;
  resetUrl: string;
  expiresIn: string; // e.g., "1 hour"
  ipAddress?: string;
  userAgent?: string;
}

export interface EmailResponse {
  id: string;
  success: boolean;
  error?: string;
}

export interface EmailTemplate {
  subject: string;
  html: string;
  text: string;
}

/**
 * Email Service Class
 * Implements singleton pattern for efficient resource usage
 */
export class EmailService {
  private static instance: EmailService;
  private resend: Resend | null = null;
  private config: z.infer<typeof envSchema>;
  private isDevelopment: boolean;

  private constructor() {
    // Validate environment configuration
    this.config = this.validateEnvironment();
    this.isDevelopment = this.config.NODE_ENV === 'development';

    // Initialize Resend client if API key is provided
    // Force production mode for email testing
    if (this.config.RESEND_API_KEY) {
      this.resend = new Resend(this.config.RESEND_API_KEY);
      console.log('✅ Resend client initialized with API key');
    }
  }

  /**
   * Get singleton instance
   */
  public static getInstance(): EmailService {
    if (!EmailService.instance) {
      EmailService.instance = new EmailService();
    }
    return EmailService.instance;
  }

  /**
   * Validate environment configuration
   */
  private validateEnvironment(): z.infer<typeof envSchema> {
    try {
      return envSchema.parse(process.env);
    } catch (error) {
      console.warn('Email service configuration missing or invalid:', error);
      // Return default configuration for development
      return {
        EMAIL_FROM_ADDRESS: 'noreply@example.com',
        EMAIL_FROM_NAME: 'Playbook Builder',
        NODE_ENV: 'development',
      };
    }
  }

  /**
   * Send an email
   */
  public async send(options: EmailOptions): Promise<EmailResponse> {
    try {
      // Validate email options
      this.validateEmailOptions(options);

      // Use production mode if Resend is available
      if (this.resend) {
        console.log('📧 Sending email via Resend to:', options.to);
        return await this.sendProductionEmail(options);
      }

      // Fallback to development mode - log to console
      return this.sendDevelopmentEmail(options);
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      
      // Log email send failure
      await this.logEmailEvent({
        action: 'email_send_failed',
        email: Array.isArray(options.to) ? options.to[0] : options.to,
        success: false,
        error: errorMessage,
        metadata: {
          subject: options.subject,
          provider: this.isDevelopment ? 'console' : 'resend',
        },
      });

      return {
        id: 'error',
        success: false,
        error: errorMessage,
      };
    }
  }

  /**
   * Send password reset email
   */
  public async sendPasswordResetEmail(data: PasswordResetEmailData): Promise<EmailResponse> {
    const template = this.getPasswordResetTemplate(data);
    
    const response = await this.send({
      to: data.email,
      subject: template.subject,
      html: template.html,
      text: template.text,
      tags: [
        { name: 'type', value: 'password-reset' },
        { name: 'environment', value: this.config.NODE_ENV },
      ],
    });

    // Log password reset email event
    await this.logEmailEvent({
      action: response.success ? 'password_reset_email_sent' : 'password_reset_email_failed',
      email: data.email,
      success: response.success,
      error: response.error,
      metadata: {
        userName: data.userName,
        ipAddress: data.ipAddress,
        userAgent: data.userAgent,
        expiresIn: data.expiresIn,
      },
    });

    return response;
  }

  /**
   * Send email in development mode (console logging)
   */
  private sendDevelopmentEmail(options: EmailOptions): EmailResponse {
    const emailId = `dev-${Date.now()}-${Math.random().toString(36).substring(7)}`;
    
    console.log('\n========================================');
    console.log('📧 DEVELOPMENT EMAIL');
    console.log('========================================');
    console.log(`ID: ${emailId}`);
    console.log(`From: ${this.config.EMAIL_FROM_NAME} <${this.config.EMAIL_FROM_ADDRESS}>`);
    console.log(`To: ${Array.isArray(options.to) ? options.to.join(', ') : options.to}`);
    if (options.cc) console.log(`CC: ${Array.isArray(options.cc) ? options.cc.join(', ') : options.cc}`);
    if (options.bcc) console.log(`BCC: ${Array.isArray(options.bcc) ? options.bcc.join(', ') : options.bcc}`);
    if (options.replyTo) console.log(`Reply-To: ${options.replyTo}`);
    console.log(`Subject: ${options.subject}`);
    console.log('----------------------------------------');
    if (options.text) {
      console.log('TEXT VERSION:');
      console.log(options.text);
      console.log('----------------------------------------');
    }
    if (options.html) {
      console.log('HTML VERSION:');
      console.log(options.html);
    }
    if (options.tags && options.tags.length > 0) {
      console.log('----------------------------------------');
      console.log('TAGS:', options.tags);
    }
    console.log('========================================\n');

    return {
      id: emailId,
      success: true,
    };
  }

  /**
   * Send email in production mode (via Resend)
   */
  private async sendProductionEmail(options: EmailOptions): Promise<EmailResponse> {
    if (!this.resend) {
      throw new Error('Resend client not initialized. Please check RESEND_API_KEY.');
    }

    try {
      const response = await this.resend.emails.send({
        from: `${this.config.EMAIL_FROM_NAME} <${this.config.EMAIL_FROM_ADDRESS}>`,
        to: options.to,
        subject: options.subject,
        html: options.html,
        text: options.text,
        reply_to: options.replyTo,
        cc: options.cc,
        bcc: options.bcc,
        tags: options.tags,
        headers: options.headers,
      });

      if (response.error) {
        throw new Error(response.error.message);
      }

      return {
        id: response.data?.id || 'unknown',
        success: true,
      };
    } catch (error) {
      if (error instanceof Error) {
        throw error;
      }
      throw new Error('Failed to send email via Resend');
    }
  }

  /**
   * Validate email options
   */
  private validateEmailOptions(options: EmailOptions): void {
    if (!options.to || (Array.isArray(options.to) && options.to.length === 0)) {
      throw new Error('Email recipient is required');
    }

    if (!options.subject) {
      throw new Error('Email subject is required');
    }

    if (!options.html && !options.text) {
      throw new Error('Email content (HTML or text) is required');
    }

    // Validate email addresses
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    const recipients = Array.isArray(options.to) ? options.to : [options.to];
    
    for (const email of recipients) {
      if (!emailRegex.test(email)) {
        throw new Error(`Invalid email address: ${email}`);
      }
    }
  }

  /**
   * Get password reset email template
   */
  private getPasswordResetTemplate(data: PasswordResetEmailData): EmailTemplate {
    const userName = data.userName || 'User';
    
    const html = `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <title>Reset Your Password</title>
          <style>
            body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; }
            .container { max-width: 600px; margin: 0 auto; padding: 20px; }
            .header { background-color: #0070f3; color: white; padding: 30px; border-radius: 8px 8px 0 0; text-align: center; }
            .content { background-color: #ffffff; padding: 30px; border: 1px solid #e5e7eb; border-radius: 0 0 8px 8px; }
            .button { display: inline-block; padding: 12px 24px; background-color: #0070f3; color: white; text-decoration: none; border-radius: 6px; font-weight: 600; margin: 20px 0; }
            .footer { margin-top: 30px; padding-top: 20px; border-top: 1px solid #e5e7eb; font-size: 14px; color: #6b7280; }
            .warning { background-color: #fef3c7; border: 1px solid #fbbf24; padding: 12px; border-radius: 6px; margin: 20px 0; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1>Password Reset Request</h1>
            </div>
            <div class="content">
              <p>Hi ${userName},</p>
              <p>We received a request to reset your password for your Playbook Builder account.</p>
              <p>Click the button below to reset your password:</p>
              <div style="text-align: center;">
                <a href="${data.resetUrl}" class="button">Reset Password</a>
              </div>
              <p>Or copy and paste this link into your browser:</p>
              <p style="word-break: break-all; color: #0070f3;">${data.resetUrl}</p>
              <div class="warning">
                <strong>⚠️ Important:</strong> This link will expire in ${data.expiresIn}. If you didn't request this password reset, please ignore this email or contact support if you have concerns.
              </div>
              <div class="footer">
                <p>For security reasons, this link can only be used once.</p>
                <p>If you need help, please contact our support team.</p>
                <p>Best regards,<br>The Playbook Builder Team</p>
              </div>
            </div>
          </div>
        </body>
      </html>
    `;

    const text = `
Hi ${userName},

We received a request to reset your password for your Playbook Builder account.

To reset your password, please visit the following link:
${data.resetUrl}

This link will expire in ${data.expiresIn}.

If you didn't request this password reset, please ignore this email or contact support if you have concerns.

For security reasons, this link can only be used once.

Best regards,
The Playbook Builder Team
    `.trim();

    return {
      subject: 'Reset Your Password - Playbook Builder',
      html,
      text,
    };
  }

  /**
   * Log email event to audit log
   */
  private async logEmailEvent(params: {
    action: string;
    email: string;
    success: boolean;
    error?: string;
    metadata?: Record<string, any>;
  }): Promise<void> {
    try {
      const auditEntry: AuditLogEntry = {
        userId: 'anonymous', // Use 'anonymous' for system actions (handled by logAuditEvent)
        action: params.action,
        resource: 'email',
        resourceId: params.email,
        timestamp: new Date(),
        success: params.success,
        error: params.error,
        metadata: {
          ...params.metadata,
          environment: this.config.NODE_ENV,
        },
      };

      await logAuditEvent(auditEntry);
    } catch (error) {
      // Don't throw on audit log failures - just log to console
      console.error('Failed to log email audit event:', error);
    }
  }

  /**
   * Test email configuration
   */
  public async testConfiguration(): Promise<{ success: boolean; message: string }> {
    try {
      if (!this.resend) {
        return {
          success: false,
          message: 'Resend client not initialized. Please check RESEND_API_KEY.',
        };
      }

      // Try to send a test email to verify configuration
      const testEmail = `test-${Date.now()}@example.com`;
      const response = await this.send({
        to: testEmail,
        subject: 'Email Configuration Test',
        text: 'This is a test email to verify the email service configuration.',
      });

      if (response.success) {
        return {
          success: true,
          message: 'Email service is properly configured and ready to send emails.',
        };
      }

      return {
        success: false,
        message: response.error || 'Failed to send test email.',
      };
    } catch (error) {
      return {
        success: false,
        message: error instanceof Error ? error.message : 'Unknown configuration error',
      };
    }
  }

  /**
   * Get email service status
   */
  public getStatus(): {
    mode: string;
    configured: boolean;
    provider: string;
    fromAddress: string;
    fromName: string;
  } {
    return {
      mode: this.config.NODE_ENV,
      configured: !!this.resend,
      provider: this.resend ? 'resend' : 'console',
      fromAddress: this.config.EMAIL_FROM_ADDRESS,
      fromName: this.config.EMAIL_FROM_NAME,
    };
  }
}

// Export singleton instance getter
export const getEmailService = () => EmailService.getInstance();