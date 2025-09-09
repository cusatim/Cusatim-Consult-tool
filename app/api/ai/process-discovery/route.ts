// Import polyfills first to fix 'self is not defined' error
import '@/lib/polyfills.js'
import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';
import { ClaudeService } from '@/lib/ai/services/claude.service';

/**
 * API endpoint for Run of Show process discovery using Claude AI
 */
export async function POST(request: NextRequest) {
  try {
    // Check authentication
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const { messages, systemPrompt, maxTokens = 1000, temperature = 0.3 } = await request.json();

    // Initialize Claude service
    const claudeService = new ClaudeService({
      maxTokens,
      temperature,
    });

    // Prepare the full prompt for process discovery
    const fullSystemPrompt = `${systemPrompt}

You are helping users document their business processes as comprehensive Run of Shows. 
Extract structured information including:
- Process overview (title, description, objective)
- Stakeholders and their roles
- Process steps with details
- Pain points and solutions
- Success metrics and checkpoints

Respond in JSON format with:
{
  "assistantResponse": "Your conversational response to the user",
  "extractedData": {
    // Structured data extracted from the conversation
  },
  "confidence": 0.0-1.0,
  "nextQuestionType": "OVERVIEW|STAKEHOLDER|STEPS|DETAILS|VALIDATION"
}`;

    // Call Claude API
    const response = await claudeService.sendMessage(
      messages,
      fullSystemPrompt,
      {
        maxTokens,
        temperature
      }
    );

    // Parse and validate response
    let parsedResponse;
    try {
      parsedResponse = JSON.parse(response.content);
    } catch (parseError) {
      // If response isn't valid JSON, wrap it
      parsedResponse = {
        assistantResponse: response.content,
        extractedData: {},
        confidence: 0.7,
        nextQuestionType: 'STEPS'
      };
    }

    return NextResponse.json({
      content: JSON.stringify(parsedResponse),
      confidence: parsedResponse.confidence || 0.8,
      nextQuestionType: parsedResponse.nextQuestionType || 'STEPS',
      usage: response.usage
    });

  } catch (error: any) {
    console.error('Process discovery API error:', error);
    
    // Determine error type and appropriate response
    if (error.name === 'ClaudeAPIError') {
      // Specific Claude API errors
      return NextResponse.json({
        error: true,
        message: error.message,
        code: error.statusCode || 500,
        retryAfter: error.retryAfter
      }, { status: error.statusCode || 500 });
    }
    
    if (error.message?.includes('ANTHROPIC_API_KEY')) {
      // API key configuration error
      return NextResponse.json({
        error: true,
        message: 'AI service not configured. Please contact support.',
        code: 401
      }, { status: 401 });
    }
    
    // Generic error with fallback for UX
    return NextResponse.json({
      error: true,
      message: error.message || 'Failed to process with AI service',
      code: 500,
      // Include fallback content for graceful degradation
      fallbackContent: JSON.stringify({
        assistantResponse: "I'm having trouble connecting to the AI service. You can continue describing your process, and I'll process it once the connection is restored.",
        extractedData: {},
        confidence: 0,
        nextQuestionType: 'OVERVIEW'
      })
    }, { status: 500 });
  }
}

// Force dynamic rendering to prevent static analysis issues during build
export const dynamic = 'force-dynamic'
