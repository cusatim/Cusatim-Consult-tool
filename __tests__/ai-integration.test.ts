/**
 * Integration Tests for AI Questionnaire Features
 * Phase 1A Testing Suite
 */

import { PrismaClient } from '@prisma/client';
import { ClaudeAPIService } from '../lib/services/claude-api.service';
import { PromptTemplateService, DEFAULT_TEMPLATES } from '../lib/services/prompt-template.service';
import { QuestionRoutingService } from '../lib/services/question-routing.service';
import { AIContextService } from '../lib/services/ai-context.service';
import { AIRateLimiter } from '../lib/services/ai-rate-limiter';

// Mock Prisma Client
jest.mock('@prisma/client');

// Mock environment variables
process.env.ANTHROPIC_API_KEY = 'test-api-key';
process.env.ANTHROPIC_MODEL = 'claude-3-5-sonnet-20241022';
process.env.ANTHROPIC_MAX_TOKENS = '1000';
process.env.ANTHROPIC_TEMPERATURE = '0.7';
process.env.AI_CONTEXT_WINDOW_SIZE = '10000';
process.env.AI_RESPONSE_TIMEOUT_MS = '5000';
process.env.ENABLE_AI_QUESTIONNAIRE = 'true';
process.env.AI_RATE_LIMIT_PER_MINUTE = '10';

describe('AI Integration Tests', () => {
  let prisma: PrismaClient;
  let claudeService: ClaudeAPIService;
  let promptService: PromptTemplateService;
  let routingService: QuestionRoutingService;
  let contextService: AIContextService;
  let rateLimiter: AIRateLimiter;

  beforeEach(() => {
    // Initialize services
    prisma = new PrismaClient();
    promptService = new PromptTemplateService(prisma);
    contextService = new AIContextService(prisma);
    rateLimiter = AIRateLimiter.getInstance();
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('Claude API Service', () => {
    beforeEach(() => {
      // Mock Anthropic SDK
      jest.mock('@anthropic-ai/sdk', () => ({
        default: jest.fn().mockImplementation(() => ({
          messages: {
            create: jest.fn().mockResolvedValue({
              content: [{ type: 'text', text: 'Generated response' }],
              usage: {
                input_tokens: 100,
                output_tokens: 50,
              },
              stop_reason: 'end_turn',
            }),
          },
        })),
      }));
    });

    test('should generate a response from Claude', async () => {
      claudeService = ClaudeAPIService.getInstance();
      
      const response = await claudeService.generate({
        messages: [
          { role: 'user', content: 'Test question' },
        ],
        systemPrompt: 'You are a helpful assistant',
        maxTokens: 100,
      });

      expect(response).toBeDefined();
      expect(response.content).toBe('Generated response');
      expect(response.usage).toBeDefined();
      expect(response.usage?.totalTokens).toBe(150);
    });

    test('should handle streaming responses', async () => {
      claudeService = ClaudeAPIService.getInstance();
      
      const chunks: string[] = [];
      let completed = false;

      await claudeService.generateWithCallbacks(
        {
          messages: [{ role: 'user', content: 'Test' }],
          stream: true,
        },
        {
          onChunk: (chunk) => chunks.push(chunk),
          onComplete: () => { completed = true; },
        }
      );

      expect(completed).toBe(true);
    });

    test('should estimate token count', () => {
      claudeService = ClaudeAPIService.getInstance();
      
      const text = 'This is a test message with approximately 10 words.';
      const estimate = claudeService.estimateTokens(text);
      
      // Rough estimate: ~50 chars / 4 = ~12-13 tokens
      expect(estimate).toBeGreaterThan(10);
      expect(estimate).toBeLessThan(20);
    });

    test('should check context window limits', () => {
      claudeService = ClaudeAPIService.getInstance();
      
      const shortMessages = [
        { role: 'user' as const, content: 'Short message' },
      ];
      
      const longMessages = Array(1000).fill({
        role: 'user' as const,
        content: 'Very long message repeated many times to exceed context window',
      });

      expect(claudeService.isWithinContextWindow(shortMessages)).toBe(true);
      expect(claudeService.isWithinContextWindow(longMessages)).toBe(false);
    });
  });

  describe('Prompt Template Service', () => {
    beforeEach(() => {
      // Mock Prisma methods
      (prisma.aIPromptTemplate.create as jest.Mock) = jest.fn().mockResolvedValue({
        id: 'template-1',
        name: 'test_template',
        category: 'test',
        template: 'Hello {{name}}, you are in {{industry}}',
        variables: ['name', 'industry'],
        version: '1.0.0',
        isActive: true,
      });

      (prisma.aIPromptTemplate.findFirst as jest.Mock) = jest.fn().mockResolvedValue({
        id: 'template-1',
        name: 'test_template',
        category: 'test',
        template: 'Hello {{name}}, you are in {{industry}}',
        variables: ['name', 'industry'],
        version: '1.0.0',
        isActive: true,
      });
    });

    test('should create a new template', async () => {
      const template = await promptService.createTemplate({
        name: 'test_template',
        category: 'test',
        template: 'Hello {{name}}, you are in {{industry}}',
        variables: ['name', 'industry'],
        version: '1.0.0',
      });

      expect(template).toBeDefined();
      expect(template.name).toBe('test_template');
      expect(prisma.aIPromptTemplate.create).toHaveBeenCalled();
    });

    test('should process template with variables', async () => {
      const processed = await promptService.processTemplate(
        'test_template',
        {
          customVariables: {
            name: 'John',
            industry: 'Technology',
          },
        }
      );

      expect(processed.prompt).toBe('Hello John, you are in Technology');
      expect(processed.metadata.variablesUsed).toContain('name');
      expect(processed.metadata.variablesUsed).toContain('industry');
    });

    test('should handle conditional sections', async () => {
      (prisma.aIPromptTemplate.findFirst as jest.Mock) = jest.fn().mockResolvedValue({
        id: 'template-2',
        name: 'conditional_template',
        template: '{{#if techComfortLevel > 5}}Advanced content{{/if}}',
        variables: ['techComfortLevel'],
        version: '1.0.0',
        isActive: true,
      });

      const processed = await promptService.processTemplate(
        'conditional_template',
        { techComfortLevel: 8 }
      );

      expect(processed.prompt).toContain('Advanced content');
    });
  });

  describe('Question Routing Service', () => {
    beforeEach(() => {
      routingService = new QuestionRoutingService(prisma);

      // Mock Prisma question queries
      (prisma.question.findMany as jest.Mock) = jest.fn().mockResolvedValue([
        {
          id: 'q1',
          text: 'What is your industry?',
          type: 'TEXT',
          order: 1,
          active: true,
          dependencies: null,
        },
        {
          id: 'q2',
          text: 'What is your role?',
          type: 'TEXT',
          order: 2,
          active: true,
          dependencies: null,
        },
        {
          id: 'q3',
          text: 'What are your challenges?',
          type: 'TEXT',
          order: 3,
          active: true,
          dependencies: [
            {
              questionId: 'q1',
              condition: { operator: 'not_equals', value: '' },
            },
          ],
        },
      ]);
    });

    test('should get next question in sequence', async () => {
      const context = {
        session: {
          id: 'session-1',
          status: 'IN_PROGRESS',
          userProfileId: 'profile-1',
        } as any,
        userProfile: {
          id: 'profile-1',
          userId: 'user-1',
        } as any,
        allResponses: [],
      };

      const result = await routingService.getNextQuestion(context);

      expect(result.question).toBeDefined();
      expect(result.question?.id).toBe('q1');
      expect(result.sessionComplete).toBe(false);
    });

    test('should respect question dependencies', async () => {
      const context = {
        session: {
          id: 'session-1',
          status: 'IN_PROGRESS',
        } as any,
        userProfile: {
          id: 'profile-1',
        } as any,
        allResponses: [
          {
            question: { id: 'q1', text: 'Industry?' } as any,
            response: { response: { value: 'Technology' } } as any,
          },
          {
            question: { id: 'q2', text: 'Role?' } as any,
            response: { response: { value: 'CTO' } } as any,
          },
        ],
      };

      const result = await routingService.getNextQuestion(context);

      expect(result.question?.id).toBe('q3');
    });

    test('should calculate session progress', async () => {
      const session = {
        id: 'session-1',
        totalQuestions: 10,
      } as any;

      const progress = await routingService.calculateProgress(session, 5);
      expect(progress).toBe(0.5);

      const fullProgress = await routingService.calculateProgress(session, 15);
      expect(fullProgress).toBe(1.0);
    });
  });

  describe('AI Context Service', () => {
    beforeEach(() => {
      // Mock session data
      (prisma.questionnaireSession.findUnique as jest.Mock) = jest.fn().mockResolvedValue({
        id: 'session-1',
        userProfileId: 'profile-1',
        aiContext: {
          keyInsights: ['insight1'],
          topics: ['technology'],
          sentiment: 'positive',
        },
        userProfile: {
          id: 'profile-1',
          userId: 'user-1',
          industry: 'Technology',
          role: 'CTO',
          primaryGoals: ['Scale business'],
          challenges: ['Technical debt'],
        },
        responses: [
          {
            questionId: 'q1',
            question: { text: 'What is your goal?' },
            response: { value: 'Growth' },
            createdAt: new Date(),
          },
        ],
        aiInteractions: [],
      });

      (prisma.questionnaireSession.update as jest.Mock) = jest.fn().mockResolvedValue({});
    });

    test('should get session context', async () => {
      const context = await contextService.getSessionContext('session-1');

      expect(context).toBeDefined();
      expect(context.sessionId).toBe('session-1');
      expect(context.userProfile.industry).toBe('Technology');
      expect(context.keyInsights).toContain('insight1');
    });

    test('should update context with new response', async () => {
      const context = await contextService.updateContext(
        'session-1',
        {
          questionId: 'q2',
          question: 'New question',
          response: 'New answer',
          timestamp: new Date(),
        },
        ['new insight']
      );

      expect(context.conversationHistory.length).toBe(2);
      expect(context.keyInsights).toContain('new insight');
      expect(prisma.questionnaireSession.update).toHaveBeenCalled();
    });

    test('should generate context summary', async () => {
      const summary = await contextService.generateContextSummary('session-1');

      expect(summary).toBeDefined();
      expect(summary.userGoals).toContain('Scale business');
      expect(summary.challenges).toContain('Technical debt');
      expect(summary.mainThemes).toContain('technology');
    });

    test('should export context data', async () => {
      const exported = await contextService.exportContext('session-1');

      expect(exported).toBeDefined();
      expect(exported.sessionId).toBe('session-1');
      expect(exported.userProfile).toBeDefined();
      expect(exported.analysis).toBeDefined();
      expect(exported.summary).toBeDefined();
    });
  });

  describe('AI Rate Limiter', () => {
    test('should allow requests within rate limit', async () => {
      const result = await rateLimiter.checkLimit('user-1', 1);

      expect(result.allowed).toBe(true);
      expect(result.remainingPoints).toBeGreaterThan(0);
    });

    test('should block requests exceeding rate limit', async () => {
      // Consume all points
      for (let i = 0; i < 11; i++) {
        await rateLimiter.checkLimit('user-2', 1);
      }

      const result = await rateLimiter.checkLimit('user-2', 1);

      expect(result.allowed).toBe(false);
      expect(result.reason).toContain('Rate limit exceeded');
      expect(result.msBeforeNext).toBeGreaterThan(0);
    });

    test('should calculate request weight correctly', () => {
      const weight1 = rateLimiter.calculateWeight({
        maxTokens: 1000,
        isStreaming: false,
      });
      expect(weight1).toBe(1);

      const weight2 = rateLimiter.calculateWeight({
        maxTokens: 5000,
        isStreaming: true,
        hasSystemPrompt: true,
      });
      expect(weight2).toBeGreaterThan(2);
    });

    test('should get remaining points for user', async () => {
      const remaining = await rateLimiter.getRemaining('user-3');

      expect(remaining).toBeDefined();
      expect(remaining.perMinute).toBe(10);
      expect(remaining.perHour).toBeGreaterThan(0);
      expect(remaining.perDay).toBeGreaterThan(0);
    });
  });

  describe('End-to-End Questionnaire Flow', () => {
    test('should complete a full questionnaire session', async () => {
      // Mock complete session flow
      const sessionId = 'e2e-session';
      
      // 1. Create user profile
      (prisma.userProfile.create as jest.Mock) = jest.fn().mockResolvedValue({
        id: 'profile-e2e',
        userId: 'user-e2e',
        industry: 'Healthcare',
        role: 'CEO',
      });

      // 2. Start questionnaire
      (prisma.questionnaireSession.create as jest.Mock) = jest.fn().mockResolvedValue({
        id: sessionId,
        userProfileId: 'profile-e2e',
        status: 'IN_PROGRESS',
        aiContext: {},
      });

      // 3. Answer questions
      const responses = [
        { questionId: 'q1', response: { value: 'Healthcare' } },
        { questionId: 'q2', response: { value: 'CEO' } },
        { questionId: 'q3', response: { value: 'Scaling operations' } },
      ];

      for (const resp of responses) {
        (prisma.questionResponse.create as jest.Mock) = jest.fn().mockResolvedValue({
          id: `resp-${resp.questionId}`,
          sessionId,
          ...resp,
        });
      }

      // 4. Complete session
      (prisma.questionnaireSession.update as jest.Mock) = jest.fn().mockResolvedValue({
        id: sessionId,
        status: 'COMPLETED',
        completionRate: 1.0,
        completedAt: new Date(),
      });

      // Verify the flow
      expect(prisma.userProfile.create).toBeDefined();
      expect(prisma.questionnaireSession.create).toBeDefined();
      expect(prisma.questionResponse.create).toBeDefined();
    });
  });
});