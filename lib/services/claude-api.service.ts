/**
 * Claude API Integration Service
 * Provides secure, rate-limited access to Anthropic's Claude API
 * with support for streaming responses and context preservation
 */

import Anthropic from '@anthropic-ai/sdk';
import { z } from 'zod';

// Environment configuration schema
const envSchema = z.object({
  ANTHROPIC_API_KEY: z.string().min(1),
  ANTHROPIC_MODEL: z.string().default('claude-3-5-sonnet-20241022'),
  ANTHROPIC_MAX_TOKENS: z.string().transform(Number).default('4096'),
  ANTHROPIC_TEMPERATURE: z.string().transform(Number).default('0.7'),
  AI_CONTEXT_WINDOW_SIZE: z.string().transform(Number).default('100000'),
  AI_RESPONSE_TIMEOUT_MS: z.string().transform(Number).default('30000'),
});

// Types
export interface ClaudeMessage {
  role: 'user' | 'assistant';
  content: string;
}

export interface ClaudeGenerationOptions {
  messages: ClaudeMessage[];
  systemPrompt?: string;
  maxTokens?: number;
  temperature?: number;
  stream?: boolean;
  stopSequences?: string[];
  metadata?: Record<string, any>;
}

export interface ClaudeResponse {
  content: string;
  usage?: {
    inputTokens: number;
    outputTokens: number;
    totalTokens: number;
  };
  stopReason?: string;
  metadata?: Record<string, any>;
}

export interface StreamCallbacks {
  onChunk?: (chunk: string) => void;
  onComplete?: (response: ClaudeResponse) => void;
  onError?: (error: Error) => void;
}

/**
 * Claude API Service Class
 * Implements singleton pattern for efficient resource usage
 */
export class ClaudeAPIService {
  private static instance: ClaudeAPIService;
  private client: Anthropic;
  private config: z.infer<typeof envSchema>;
  private requestQueue: Map<string, Promise<any>> = new Map();
  private rateLimitResetTime: number = 0;

  private constructor() {
    // Validate environment configuration
    this.config = this.validateEnvironment();
    
    // Initialize Anthropic client
    this.client = new Anthropic({
      apiKey: this.config.ANTHROPIC_API_KEY,
      maxRetries: 3,
      timeout: this.config.AI_RESPONSE_TIMEOUT_MS,
    });
  }

  /**
   * Get singleton instance
   */
  public static getInstance(): ClaudeAPIService {
    if (!ClaudeAPIService.instance) {
      ClaudeAPIService.instance = new ClaudeAPIService();
    }
    return ClaudeAPIService.instance;
  }

  /**
   * Validate environment configuration
   */
  private validateEnvironment(): z.infer<typeof envSchema> {
    try {
      return envSchema.parse(process.env);
    } catch (error) {
      console.error('Invalid Claude API configuration:', error);
      throw new Error('Claude API service is not properly configured');
    }
  }

  /**
   * Generate a response from Claude
   */
  public async generate(options: ClaudeGenerationOptions): Promise<ClaudeResponse> {
    // Check rate limiting
    await this.checkRateLimit();

    try {
      const messages = this.formatMessages(options.messages);
      
      if (options.stream) {
        return await this.generateStream(messages, options);
      }

      const response = await this.client.messages.create({
        model: this.config.ANTHROPIC_MODEL,
        max_tokens: options.maxTokens || this.config.ANTHROPIC_MAX_TOKENS,
        temperature: options.temperature ?? this.config.ANTHROPIC_TEMPERATURE,
        system: options.systemPrompt,
        messages,
        stop_sequences: options.stopSequences,
      });

      return this.formatResponse(response, options.metadata);
    } catch (error) {
      throw this.handleError(error);
    }
  }

  /**
   * Generate a streaming response from Claude
   */
  private async generateStream(
    messages: Anthropic.MessageParam[],
    options: ClaudeGenerationOptions
  ): Promise<ClaudeResponse> {
    return new Promise(async (resolve, reject) => {
      try {
        const stream = await this.client.messages.create({
          model: this.config.ANTHROPIC_MODEL,
          max_tokens: options.maxTokens || this.config.ANTHROPIC_MAX_TOKENS,
          temperature: options.temperature ?? this.config.ANTHROPIC_TEMPERATURE,
          system: options.systemPrompt,
          messages,
          stop_sequences: options.stopSequences,
          stream: true,
        });

        let fullContent = '';
        let usage = { inputTokens: 0, outputTokens: 0, totalTokens: 0 };

        for await (const chunk of stream) {
          if (chunk.type === 'content_block_delta' && chunk.delta.type === 'text_delta') {
            const text = chunk.delta.text;
            fullContent += text;
          } else if (chunk.type === 'message_start' && chunk.message.usage) {
            usage.inputTokens = chunk.message.usage.input_tokens;
          } else if (chunk.type === 'message_delta' && chunk.usage) {
            usage.outputTokens = chunk.usage.output_tokens;
            usage.totalTokens = usage.inputTokens + usage.outputTokens;
          }
        }

        resolve({
          content: fullContent,
          usage,
          metadata: options.metadata,
        });
      } catch (error) {
        reject(this.handleError(error));
      }
    });
  }

  /**
   * Generate with streaming callbacks
   */
  public async generateWithCallbacks(
    options: ClaudeGenerationOptions,
    callbacks: StreamCallbacks
  ): Promise<void> {
    // Check rate limiting
    await this.checkRateLimit();

    try {
      const messages = this.formatMessages(options.messages);
      
      const stream = await this.client.messages.create({
        model: this.config.ANTHROPIC_MODEL,
        max_tokens: options.maxTokens || this.config.ANTHROPIC_MAX_TOKENS,
        temperature: options.temperature ?? this.config.ANTHROPIC_TEMPERATURE,
        system: options.systemPrompt,
        messages,
        stop_sequences: options.stopSequences,
        stream: true,
      });

      let fullContent = '';
      let usage = { inputTokens: 0, outputTokens: 0, totalTokens: 0 };

      for await (const chunk of stream) {
        if (chunk.type === 'content_block_delta' && chunk.delta.type === 'text_delta') {
          const text = chunk.delta.text;
          fullContent += text;
          callbacks.onChunk?.(text);
        } else if (chunk.type === 'message_start' && chunk.message.usage) {
          usage.inputTokens = chunk.message.usage.input_tokens;
        } else if (chunk.type === 'message_delta' && chunk.usage) {
          usage.outputTokens = chunk.usage.output_tokens;
          usage.totalTokens = usage.inputTokens + usage.outputTokens;
        }
      }

      callbacks.onComplete?.({
        content: fullContent,
        usage,
        metadata: options.metadata,
      });
    } catch (error) {
      const err = this.handleError(error);
      callbacks.onError?.(err);
      throw err;
    }
  }

  /**
   * Format messages for Anthropic API
   */
  private formatMessages(messages: ClaudeMessage[]): Anthropic.MessageParam[] {
    return messages.map(msg => ({
      role: msg.role,
      content: msg.content,
    }));
  }

  /**
   * Format API response
   */
  private formatResponse(
    response: Anthropic.Message,
    metadata?: Record<string, any>
  ): ClaudeResponse {
    const content = response.content
      .filter(block => block.type === 'text')
      .map(block => (block as any).text)
      .join('');

    return {
      content,
      usage: response.usage ? {
        inputTokens: response.usage.input_tokens,
        outputTokens: response.usage.output_tokens,
        totalTokens: response.usage.input_tokens + response.usage.output_tokens,
      } : undefined,
      stopReason: response.stop_reason || undefined,
      metadata,
    };
  }

  /**
   * Check and enforce rate limiting
   */
  private async checkRateLimit(): Promise<void> {
    const now = Date.now();
    if (this.rateLimitResetTime > now) {
      const waitTime = this.rateLimitResetTime - now;
      await new Promise(resolve => setTimeout(resolve, waitTime));
    }
  }

  /**
   * Handle API errors
   */
  private handleError(error: any): Error {
    if (error instanceof Anthropic.APIError) {
      // Handle rate limiting
      if (error.status === 429) {
        const retryAfter = error.headers?.['retry-after'];
        if (retryAfter) {
          this.rateLimitResetTime = Date.now() + (parseInt(retryAfter) * 1000);
        }
        return new Error(`Rate limit exceeded. Please try again in ${retryAfter} seconds.`);
      }

      // Handle other API errors
      if (error.status === 401) {
        return new Error('Invalid API key. Please check your configuration.');
      }
      
      if (error.status === 400) {
        return new Error(`Invalid request: ${error.message}`);
      }

      return new Error(`Claude API error: ${error.message}`);
    }

    // Handle network errors
    if (error.code === 'ECONNREFUSED' || error.code === 'ETIMEDOUT') {
      return new Error('Unable to connect to Claude API. Please check your internet connection.');
    }

    // Generic error
    return error instanceof Error ? error : new Error('An unexpected error occurred');
  }

  /**
   * Calculate token count for a message (approximation)
   */
  public estimateTokens(text: string): number {
    // Rough approximation: 1 token ≈ 4 characters
    return Math.ceil(text.length / 4);
  }

  /**
   * Check if content fits within context window
   */
  public isWithinContextWindow(messages: ClaudeMessage[]): boolean {
    const totalTokens = messages.reduce((sum, msg) => {
      return sum + this.estimateTokens(msg.content);
    }, 0);
    
    return totalTokens < this.config.AI_CONTEXT_WINDOW_SIZE;
  }

  /**
   * Truncate messages to fit within context window
   */
  public truncateToContextWindow(messages: ClaudeMessage[]): ClaudeMessage[] {
    const maxTokens = this.config.AI_CONTEXT_WINDOW_SIZE;
    let totalTokens = 0;
    const truncatedMessages: ClaudeMessage[] = [];

    // Process messages in reverse order (keep most recent)
    for (let i = messages.length - 1; i >= 0; i--) {
      const msg = messages[i];
      const msgTokens = this.estimateTokens(msg.content);
      
      if (totalTokens + msgTokens <= maxTokens) {
        truncatedMessages.unshift(msg);
        totalTokens += msgTokens;
      } else {
        // Truncate this message if there's room for part of it
        const remainingTokens = maxTokens - totalTokens;
        if (remainingTokens > 100) { // Only include if meaningful content remains
          const truncatedLength = remainingTokens * 4; // Convert tokens to chars
          truncatedMessages.unshift({
            ...msg,
            content: msg.content.substring(0, truncatedLength) + '... [truncated]',
          });
        }
        break;
      }
    }

    return truncatedMessages;
  }

  /**
   * Create a deduplication key for caching
   */
  private createCacheKey(options: ClaudeGenerationOptions): string {
    const key = JSON.stringify({
      messages: options.messages,
      systemPrompt: options.systemPrompt,
      temperature: options.temperature,
      maxTokens: options.maxTokens,
    });
    return Buffer.from(key).toString('base64');
  }

  /**
   * Generate with caching (for identical requests)
   */
  public async generateWithCache(
    options: ClaudeGenerationOptions,
    ttlSeconds: number = 3600
  ): Promise<ClaudeResponse> {
    const cacheKey = this.createCacheKey(options);
    
    // Check if request is already in progress
    if (this.requestQueue.has(cacheKey)) {
      return await this.requestQueue.get(cacheKey);
    }

    // Create new request promise
    const requestPromise = this.generate(options);
    this.requestQueue.set(cacheKey, requestPromise);

    // Clean up after TTL
    setTimeout(() => {
      this.requestQueue.delete(cacheKey);
    }, ttlSeconds * 1000);

    try {
      return await requestPromise;
    } catch (error) {
      this.requestQueue.delete(cacheKey);
      throw error;
    }
  }
}

// Export singleton instance getter
export const getClaudeService = () => ClaudeAPIService.getInstance();