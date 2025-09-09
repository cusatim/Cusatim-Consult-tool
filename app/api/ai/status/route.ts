import { NextRequest, NextResponse } from 'next/server';
import { ClaudeService } from '@/lib/ai/services/claude.service';

/**
 * API Status Endpoint
 * Checks the health and availability of the Claude AI service
 */
export async function GET(request: NextRequest) {
  const startTime = Date.now();
  
  try {
    // Check if API key is configured
    const apiKey = process.env.ANTHROPIC_API_KEY;
    if (!apiKey) {
      return NextResponse.json({
        status: 'error',
        message: 'AI service not configured',
        details: {
          hasApiKey: false,
          model: process.env.CLAUDE_MODEL || 'not configured',
          timestamp: new Date().toISOString()
        }
      }, { status: 503 });
    }

    // Test actual connection to Claude
    const claudeService = new ClaudeService();
    const isConnected = await claudeService.testConnection();
    
    const responseTime = Date.now() - startTime;
    
    if (!isConnected) {
      return NextResponse.json({
        status: 'error',
        message: 'Unable to connect to AI service',
        details: {
          hasApiKey: true,
          model: process.env.CLAUDE_MODEL || 'claude-3-5-sonnet-20241022',
          responseTime,
          timestamp: new Date().toISOString()
        }
      }, { status: 503 });
    }
    
    // All checks passed
    return NextResponse.json({
      status: 'operational',
      message: 'AI service is operational',
      details: {
        hasApiKey: true,
        model: process.env.CLAUDE_MODEL || 'claude-3-5-sonnet-20241022',
        maxTokens: process.env.CLAUDE_MAX_TOKENS || '4096',
        temperature: process.env.CLAUDE_TEMPERATURE || '0.7',
        responseTime,
        timestamp: new Date().toISOString()
      }
    });
    
  } catch (error: any) {
    console.error('AI status check error:', error);
    
    const responseTime = Date.now() - startTime;
    
    return NextResponse.json({
      status: 'error',
      message: error.message || 'Failed to check AI service status',
      details: {
        error: error.message,
        responseTime,
        timestamp: new Date().toISOString()
      }
    }, { status: 503 });
  }
}

/**
 * Health check with detailed diagnostics
 */
export async function POST(request: NextRequest) {
  try {
    const { testMessage = 'Test message for diagnostics' } = await request.json();
    
    const claudeService = new ClaudeService();
    const startTime = Date.now();
    
    // Attempt to send a test message
    const response = await claudeService.sendMessage(
      [{ role: 'user', content: testMessage }],
      'You are a diagnostic assistant. Respond briefly to confirm the connection works.'
    );
    
    const responseTime = Date.now() - startTime;
    
    return NextResponse.json({
      status: 'success',
      diagnostics: {
        connectionSuccessful: true,
        responseTime,
        tokensUsed: response.usage.totalTokens,
        model: response.model,
        responsePreview: response.content.substring(0, 100),
        timestamp: new Date().toISOString()
      }
    });
    
  } catch (error: any) {
    return NextResponse.json({
      status: 'error',
      diagnostics: {
        connectionSuccessful: false,
        error: error.message,
        errorType: error.name,
        timestamp: new Date().toISOString()
      }
    }, { status: 503 });
  }
}