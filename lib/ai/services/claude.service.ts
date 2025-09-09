/**
 * Claude AI Service
 * Manages all interactions with the Anthropic Claude API
 * Implements streaming, rate limiting, and error handling
 */

import Anthropic from '@anthropic-ai/sdk';
import { RateLimiterMemory } from 'rate-limiter-flexible';
import { prisma } from '../../prisma';
import type { 
  Message, 
  MessageParam, 
  MessageStreamEvent,
  TextBlock 
} from '@anthropic-ai/sdk/resources/messages';

// Configuration
const CLAUDE_MODEL = process.env.CLAUDE_MODEL || 'claude-3-5-sonnet-20241022';
const MAX_TOKENS = parseInt(process.env.CLAUDE_MAX_TOKENS || '4096');
const TEMPERATURE = parseFloat(process.env.CLAUDE_TEMPERATURE || '0.7');

// Rate limiting configuration
const rateLimiter = new RateLimiterMemory({
  points: parseInt(process.env.CLAUDE_RATE_LIMIT_POINTS || '100'), // Number of requests
  duration: parseInt(process.env.CLAUDE_RATE_LIMIT_DURATION || '60'), // Per 60 seconds
  blockDuration: 60, // Block for 60 seconds after exceeding limit
});

// Custom error types
export class ClaudeAPIError extends Error {
  constructor(
    message: string,
    public statusCode?: number,
    public retryAfter?: number,
    public details?: any
  ) {
    super(message);
    this.name = 'ClaudeAPIError';
  }
}

export class ClaudeRateLimitError extends ClaudeAPIError {
  constructor(retryAfter: number) {
    super('Rate limit exceeded', 429, retryAfter);
    this.name = 'ClaudeRateLimitError';
  }
}

export interface ClaudeServiceConfig {
  apiKey?: string;
  model?: string;
  maxTokens?: number;
  temperature?: number;
  topP?: number;
  stream?: boolean;
}

export interface ClaudeResponse {
  content: string;
  model: string;
  usage: {
    inputTokens: number;
    outputTokens: number;
    totalTokens: number;
  };
  stopReason?: string;
  metadata?: Record<string, any>;
}

export interface StreamingClaudeResponse {
  stream: AsyncIterable<string>;
  metadata: Promise<{
    model: string;
    usage: {
      inputTokens: number;
      outputTokens: number;
      totalTokens: number;
    };
  }>;
}

export class ClaudeService {
  private client: Anthropic;
  private config: Required<ClaudeServiceConfig>;

  constructor(config?: ClaudeServiceConfig) {
    const apiKey = config?.apiKey || process.env.ANTHROPIC_API_KEY;
    
    if (!apiKey) {
      throw new Error('ANTHROPIC_API_KEY is required but not provided');
    }

    this.client = new Anthropic({
      apiKey,
    });

    this.config = {
      apiKey,
      model: config?.model || CLAUDE_MODEL,
      maxTokens: config?.maxTokens || MAX_TOKENS,
      temperature: config?.temperature || TEMPERATURE,
      topP: config?.topP || 1.0,
      stream: config?.stream || false,
    };
  }

  /**
   * Send a message to Claude and get a response
   */
  async sendMessage(
    messages: MessageParam[],
    systemPrompt?: string,
    options?: Partial<ClaudeServiceConfig>
  ): Promise<ClaudeResponse> {
    try {
      // Check rate limit
      await this.checkRateLimit();

      const startTime = Date.now();
      
      const response = await this.client.messages.create({
        model: options?.model || this.config.model,
        max_tokens: options?.maxTokens || this.config.maxTokens,
        temperature: options?.temperature || this.config.temperature,
        top_p: options?.topP || this.config.topP,
        messages,
        ...(systemPrompt && { system: systemPrompt }),
      });

      const latencyMs = Date.now() - startTime;

      // Extract text content from response
      const textContent = response.content
        .filter((block): block is TextBlock => block.type === 'text')
        .map(block => block.text)
        .join('\n');

      // Log interaction for analytics
      await this.logInteraction({
        prompt: JSON.stringify(messages),
        response: textContent,
        model: response.model,
        tokens: response.usage.input_tokens + response.usage.output_tokens,
        latencyMs,
        systemPrompt,
      });

      return {
        content: textContent,
        model: response.model,
        usage: {
          inputTokens: response.usage.input_tokens,
          outputTokens: response.usage.output_tokens,
          totalTokens: response.usage.input_tokens + response.usage.output_tokens,
        },
        stopReason: response.stop_reason || undefined,
        metadata: {
          latencyMs,
          id: response.id,
        },
      };
    } catch (error) {
      throw this.handleError(error);
    }
  }

  /**
   * Send a message to Claude with streaming response
   */
  async streamMessage(
    messages: MessageParam[],
    systemPrompt?: string,
    options?: Partial<ClaudeServiceConfig>
  ): Promise<StreamingClaudeResponse> {
    try {
      // Check rate limit
      await this.checkRateLimit();

      const startTime = Date.now();
      
      const stream = await this.client.messages.create({
        model: options?.model || this.config.model,
        max_tokens: options?.maxTokens || this.config.maxTokens,
        temperature: options?.temperature || this.config.temperature,
        top_p: options?.topP || this.config.topP,
        messages,
        ...(systemPrompt && { system: systemPrompt }),
        stream: true,
      });

      let fullContent = '';
      let inputTokens = 0;
      let outputTokens = 0;
      let model = '';

      // Create async generator for streaming text
      async function* textStream(): AsyncIterable<string> {
        for await (const event of stream) {
          if (event.type === 'content_block_delta' && event.delta.type === 'text_delta') {
            fullContent += event.delta.text;
            yield event.delta.text;
          } else if (event.type === 'message_start') {
            model = event.message.model;
            inputTokens = event.message.usage.input_tokens;
          } else if (event.type === 'message_delta' && event.usage) {
            outputTokens = event.usage.output_tokens;
          }
        }
      }

      // Create metadata promise
      const metadata = new Promise<{
        model: string;
        usage: {
          inputTokens: number;
          outputTokens: number;
          totalTokens: number;
        };
      }>(async (resolve) => {
        // Wait for stream to complete
        for await (const _ of textStream()) {
          // Consume stream
        }

        const latencyMs = Date.now() - startTime;

        // Log interaction
        await this.logInteraction({
          prompt: JSON.stringify(messages),
          response: fullContent,
          model,
          tokens: inputTokens + outputTokens,
          latencyMs,
          systemPrompt,
        });

        resolve({
          model,
          usage: {
            inputTokens,
            outputTokens,
            totalTokens: inputTokens + outputTokens,
          },
        });
      });

      return {
        stream: textStream(),
        metadata,
      };
    } catch (error) {
      throw this.handleError(error);
    }
  }

  /**
   * Generate a question based on context
   */
  async generateQuestion(
    context: Record<string, any>,
    category?: string,
    questionType?: string
  ): Promise<{
    question: string;
    metadata: Record<string, any>;
  }> {
    const systemPrompt = `You are an AI assistant helping to generate relevant questions for a business questionnaire. 
    Generate thoughtful, contextual questions based on the provided information.
    The question should be clear, specific, and actionable.`;

    const userMessage = this.buildQuestionPrompt(context, category, questionType);

    const response = await this.sendMessage(
      [{ role: 'user', content: userMessage }],
      systemPrompt
    );

    // Parse the response to extract question and metadata
    return this.parseQuestionResponse(response.content);
  }

  /**
   * Analyze responses and generate follow-up questions
   */
  async analyzeAndGenerateFollowUp(
    responses: Array<{ question: string; answer: any }>,
    context: Record<string, any>
  ): Promise<{
    analysis: Record<string, any>;
    nextQuestion?: string;
    recommendations: string[];
  }> {
    const systemPrompt = `You are an AI assistant analyzing questionnaire responses to provide insights and generate follow-up questions.
    Identify patterns, gaps, and opportunities for deeper understanding.`;

    const userMessage = this.buildAnalysisPrompt(responses, context);

    const response = await this.sendMessage(
      [{ role: 'user', content: userMessage }],
      systemPrompt
    );

    return this.parseAnalysisResponse(response.content);
  }

  /**
   * Check rate limit before making API calls
   */
  private async checkRateLimit(): Promise<void> {
    try {
      await rateLimiter.consume('claude-api', 1);
    } catch (rateLimiterRes) {
      const retryAfter = Math.round(rateLimiterRes.msBeforeNext / 1000) || 60;
      throw new ClaudeRateLimitError(retryAfter);
    }
  }

  /**
   * Log AI interaction for analytics and debugging
   */
  private async logInteraction(data: {
    prompt: string;
    response: string;
    model: string;
    tokens: number;
    latencyMs: number;
    systemPrompt?: string;
  }): Promise<void> {
    try {
      // Log to database if session context is available
      if (process.env.LOG_AI_INTERACTIONS === 'true') {
        // This would be called with session context in actual usage
        console.log('AI Interaction:', {
          model: data.model,
          tokens: data.tokens,
          latencyMs: data.latencyMs,
          timestamp: new Date().toISOString(),
        });
      }
    } catch (error) {
      // Don't throw errors from logging
      console.error('Failed to log AI interaction:', error);
    }
  }

  /**
   * Handle and transform API errors
   */
  private handleError(error: any): ClaudeAPIError {
    if (error instanceof ClaudeAPIError) {
      return error;
    }

    if (error?.status === 429) {
      const retryAfter = parseInt(error?.headers?.['retry-after'] || '60');
      return new ClaudeRateLimitError(retryAfter);
    }

    if (error?.status === 401) {
      return new ClaudeAPIError('Invalid API key', 401);
    }

    if (error?.status === 400) {
      return new ClaudeAPIError('Invalid request', 400, undefined, error?.error);
    }

    if (error?.status >= 500) {
      return new ClaudeAPIError('Claude API service error', error?.status);
    }

    return new ClaudeAPIError(
      error?.message || 'Unknown error occurred',
      error?.status,
      undefined,
      error
    );
  }

  /**
   * Build question generation prompt
   */
  private buildQuestionPrompt(
    context: Record<string, any>,
    category?: string,
    questionType?: string
  ): string {
    const parts = [
      'Generate a question based on the following context:',
      `User Profile: ${JSON.stringify(context.userProfile || {})}`,
      `Previous Responses: ${JSON.stringify(context.previousResponses || [])}`,
    ];

    if (category) {
      parts.push(`Category: ${category}`);
    }

    if (questionType) {
      parts.push(`Question Type: ${questionType}`);
    }

    parts.push(
      'Provide the question in JSON format with the following structure:',
      '{ "question": "...", "type": "...", "options": [...], "metadata": {...} }'
    );

    return parts.join('\n');
  }

  /**
   * Build analysis prompt
   */
  private buildAnalysisPrompt(
    responses: Array<{ question: string; answer: any }>,
    context: Record<string, any>
  ): string {
    return `
Analyze the following questionnaire responses and provide insights:

User Context:
${JSON.stringify(context, null, 2)}

Responses:
${JSON.stringify(responses, null, 2)}

Please provide:
1. Key insights and patterns identified
2. Gaps or areas needing clarification
3. A relevant follow-up question if needed
4. 3-5 actionable recommendations

Format your response as JSON with this structure:
{
  "analysis": { "themes": [...], "patterns": [...], "gaps": [...] },
  "nextQuestion": "...",
  "recommendations": [...]
}
    `.trim();
  }

  /**
   * Parse question generation response
   */
  private parseQuestionResponse(content: string): {
    question: string;
    metadata: Record<string, any>;
  } {
    try {
      // Try to parse as JSON first
      const parsed = JSON.parse(content);
      return {
        question: parsed.question || content,
        metadata: parsed.metadata || parsed,
      };
    } catch {
      // Fallback to plain text
      return {
        question: content.trim(),
        metadata: {},
      };
    }
  }

  /**
   * Parse analysis response
   */
  private parseAnalysisResponse(content: string): {
    analysis: Record<string, any>;
    nextQuestion?: string;
    recommendations: string[];
  } {
    try {
      const parsed = JSON.parse(content);
      return {
        analysis: parsed.analysis || {},
        nextQuestion: parsed.nextQuestion,
        recommendations: parsed.recommendations || [],
      };
    } catch {
      // Fallback to basic structure
      return {
        analysis: { raw: content },
        recommendations: [],
      };
    }
  }

  /**
   * Test connection to Claude API
   */
  async testConnection(): Promise<boolean> {
    try {
      const response = await this.sendMessage(
        [{ role: 'user', content: 'Hello, this is a test message.' }],
        'You are a helpful assistant. Respond briefly.'
      );
      return !!response.content;
    } catch (error) {
      console.error('Claude API connection test failed:', error);
      return false;
    }
  }
}

// Export singleton instance for default usage (lazy initialization)
export const getClaudeService = () => {
  return new ClaudeService();
};

// For backward compatibility, create a getter that initializes on first use
let _claudeServiceInstance: ClaudeService | null = null;

export const claudeService = {
  get instance() {
    if (!_claudeServiceInstance) {
      _claudeServiceInstance = new ClaudeService();
    }
    return _claudeServiceInstance;
  },
  
  // Proxy common methods for convenience
  sendMessage: (...args: Parameters<ClaudeService['sendMessage']>) => {
    return claudeService.instance.sendMessage(...args);
  },
  
  streamMessage: (...args: Parameters<ClaudeService['streamMessage']>) => {
    return claudeService.instance.streamMessage(...args);
  },
  
  testConnection: () => {
    return claudeService.instance.testConnection();
  }
};