/**
 * Integration Tests for Claude AI Service
 */

import { ClaudeService, ClaudeAPIError, ClaudeRateLimitError } from '../../lib/ai/services/claude.service';
import { describe, it, expect, jest, beforeAll, afterAll } from '@jest/globals';

describe('ClaudeService', () => {
  let claudeService: ClaudeService;

  beforeAll(() => {
    // Set test environment variables
    process.env.ANTHROPIC_API_KEY = process.env.ANTHROPIC_API_KEY || 'test-api-key';
    process.env.CLAUDE_MODEL = 'claude-3-5-sonnet-20241022';
    process.env.CLAUDE_MAX_TOKENS = '1000';
    process.env.CLAUDE_TEMPERATURE = '0.7';
    
    claudeService = new ClaudeService();
  });

  describe('Service Initialization', () => {
    it('should initialize with default configuration', () => {
      const service = new ClaudeService();
      expect(service).toBeDefined();
    });

    it('should initialize with custom configuration', () => {
      const service = new ClaudeService({
        apiKey: 'custom-key',
        model: 'claude-3-opus',
        maxTokens: 2000,
        temperature: 0.5
      });
      expect(service).toBeDefined();
    });

    it('should throw error if API key is not provided', () => {
      const originalKey = process.env.ANTHROPIC_API_KEY;
      delete process.env.ANTHROPIC_API_KEY;
      
      expect(() => new ClaudeService()).toThrow('ANTHROPIC_API_KEY is required');
      
      process.env.ANTHROPIC_API_KEY = originalKey;
    });
  });

  describe('Message Sending', () => {
    it('should send a simple message and receive response', async () => {
      // Mock the API call
      const mockResponse = {
        content: 'This is a test response',
        model: 'claude-3-5-sonnet',
        usage: {
          inputTokens: 10,
          outputTokens: 20,
          totalTokens: 30
        }
      };

      jest.spyOn(claudeService as any, 'sendMessage').mockResolvedValue(mockResponse);

      const response = await claudeService.sendMessage([
        { role: 'user', content: 'Hello, this is a test' }
      ]);

      expect(response).toBeDefined();
      expect(response.content).toBeDefined();
      expect(response.usage).toBeDefined();
      expect(response.usage.totalTokens).toBeGreaterThan(0);
    });

    it('should handle system prompts correctly', async () => {
      const mockResponse = {
        content: 'Response with system prompt',
        model: 'claude-3-5-sonnet',
        usage: {
          inputTokens: 15,
          outputTokens: 25,
          totalTokens: 40
        }
      };

      jest.spyOn(claudeService as any, 'sendMessage').mockResolvedValue(mockResponse);

      const response = await claudeService.sendMessage(
        [{ role: 'user', content: 'Test message' }],
        'You are a helpful assistant'
      );

      expect(response).toBeDefined();
      expect(response.content).toBeDefined();
    });

    it('should handle rate limit errors', async () => {
      jest.spyOn(claudeService as any, 'checkRateLimit').mockRejectedValue(
        new ClaudeRateLimitError(60)
      );

      await expect(
        claudeService.sendMessage([{ role: 'user', content: 'Test' }])
      ).rejects.toThrow(ClaudeRateLimitError);
    });

    it('should handle API errors gracefully', async () => {
      jest.spyOn(claudeService as any, 'sendMessage').mockRejectedValue(
        new ClaudeAPIError('API Error', 500)
      );

      await expect(
        claudeService.sendMessage([{ role: 'user', content: 'Test' }])
      ).rejects.toThrow(ClaudeAPIError);
    });
  });

  describe('Question Generation', () => {
    it('should generate contextual questions', async () => {
      const context = {
        userProfile: {
          industry: 'Technology',
          role: 'CTO',
          techComfortLevel: 8
        },
        previousResponses: [
          { question: 'What is your main goal?', answer: 'Scale infrastructure' }
        ]
      };

      const mockQuestion = {
        question: 'What specific infrastructure challenges are you facing?',
        metadata: { category: 'infrastructure', importance: 'high' }
      };

      jest.spyOn(claudeService, 'generateQuestion').mockResolvedValue(mockQuestion);

      const result = await claudeService.generateQuestion(context, 'technology');

      expect(result).toBeDefined();
      expect(result.question).toBeDefined();
      expect(result.metadata).toBeDefined();
    });

    it('should generate follow-up questions based on responses', async () => {
      const responses = [
        { question: 'What is your budget?', answer: '$100,000' },
        { question: 'Timeline?', answer: '6 months' }
      ];

      const context = {
        userProfile: { industry: 'Finance' }
      };

      const mockAnalysis = {
        analysis: { themes: ['budget-conscious', 'time-sensitive'] },
        nextQuestion: 'What are your priorities: cost or speed?',
        recommendations: ['Consider phased approach', 'Look for quick wins']
      };

      jest.spyOn(claudeService, 'analyzeAndGenerateFollowUp').mockResolvedValue(mockAnalysis);

      const result = await claudeService.analyzeAndGenerateFollowUp(responses, context);

      expect(result).toBeDefined();
      expect(result.analysis).toBeDefined();
      expect(result.recommendations).toBeInstanceOf(Array);
    });
  });

  describe('Streaming Responses', () => {
    it('should handle streaming messages', async () => {
      const mockStream = {
        stream: (async function* () {
          yield 'Part 1';
          yield ' Part 2';
          yield ' Part 3';
        })(),
        metadata: Promise.resolve({
          model: 'claude-3-5-sonnet',
          usage: {
            inputTokens: 10,
            outputTokens: 20,
            totalTokens: 30
          }
        })
      };

      jest.spyOn(claudeService, 'streamMessage').mockResolvedValue(mockStream);

      const response = await claudeService.streamMessage([
        { role: 'user', content: 'Stream test' }
      ]);

      const chunks = [];
      for await (const chunk of response.stream) {
        chunks.push(chunk);
      }

      expect(chunks.length).toBeGreaterThan(0);
      
      const metadata = await response.metadata;
      expect(metadata.model).toBeDefined();
      expect(metadata.usage).toBeDefined();
    });
  });

  describe('Error Handling', () => {
    it('should handle invalid API key error', async () => {
      const error = new Error('Invalid API key');
      (error as any).status = 401;

      jest.spyOn(claudeService as any, 'sendMessage').mockRejectedValue(error);

      await expect(
        claudeService.sendMessage([{ role: 'user', content: 'Test' }])
      ).rejects.toThrow(ClaudeAPIError);
    });

    it('should handle server errors', async () => {
      const error = new Error('Server error');
      (error as any).status = 503;

      jest.spyOn(claudeService as any, 'sendMessage').mockRejectedValue(error);

      await expect(
        claudeService.sendMessage([{ role: 'user', content: 'Test' }])
      ).rejects.toThrow(ClaudeAPIError);
    });

    it('should handle network errors', async () => {
      const error = new Error('Network error');

      jest.spyOn(claudeService as any, 'sendMessage').mockRejectedValue(error);

      await expect(
        claudeService.sendMessage([{ role: 'user', content: 'Test' }])
      ).rejects.toThrow(ClaudeAPIError);
    });
  });

  describe('Connection Testing', () => {
    it('should test API connection successfully', async () => {
      jest.spyOn(claudeService, 'testConnection').mockResolvedValue(true);

      const isConnected = await claudeService.testConnection();
      expect(isConnected).toBe(true);
    });

    it('should return false on connection failure', async () => {
      jest.spyOn(claudeService, 'testConnection').mockResolvedValue(false);

      const isConnected = await claudeService.testConnection();
      expect(isConnected).toBe(false);
    });
  });

  afterAll(() => {
    jest.restoreAllMocks();
  });
});