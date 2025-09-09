/**
 * Question Routing Logic Service
 * Handles intelligent question sequencing, dependency management,
 * and dynamic routing based on user responses
 */

import { PrismaClient, Question, QuestionResponse, QuestionnaireSession, UserProfile, QuestionType } from '@prisma/client';
import { ClaudeAPIService } from './claude-api.service';
import { PromptTemplateService } from './prompt-template.service';

// Types
export interface QuestionDependency {
  questionId: string;
  condition: {
    operator: 'equals' | 'contains' | 'gt' | 'lt' | 'gte' | 'lte' | 'in' | 'not_equals';
    value: any;
  };
}

export interface QuestionRoute {
  currentQuestionId: string;
  nextQuestionId?: string;
  skipToQuestionId?: string;
  endSession?: boolean;
  generateDynamic?: boolean;
}

export interface RoutingContext {
  session: QuestionnaireSession;
  userProfile: UserProfile;
  currentResponse?: any;
  allResponses: Array<{
    question: Question;
    response: QuestionResponse;
  }>;
}

export interface NextQuestionResult {
  question: Question | null;
  isGenerated: boolean;
  reason: string;
  sessionComplete: boolean;
}

export interface QuestionGenerationRequest {
  context: RoutingContext;
  category?: string;
  specificTopic?: string;
  questionType?: QuestionType;
}

/**
 * Question Routing Service Class
 */
export class QuestionRoutingService {
  private prisma: PrismaClient;
  private claudeService: ClaudeAPIService;
  private promptService: PromptTemplateService;

  constructor(
    prisma: PrismaClient,
    claudeService?: ClaudeAPIService,
    promptService?: PromptTemplateService
  ) {
    this.prisma = prisma;
    this.claudeService = claudeService || ClaudeAPIService.getInstance();
    this.promptService = promptService || new PromptTemplateService(prisma);
  }

  /**
   * Get the next question in the questionnaire flow
   */
  async getNextQuestion(context: RoutingContext): Promise<NextQuestionResult> {
    const { session, userProfile, currentResponse, allResponses } = context;

    // Check if session is already complete
    if (session.status === 'COMPLETED') {
      return {
        question: null,
        isGenerated: false,
        reason: 'Session already completed',
        sessionComplete: true,
      };
    }

    // Get all active questions
    const activeQuestions = await this.prisma.question.findMany({
      where: { active: true },
      orderBy: { order: 'asc' },
    });

    // Get already answered question IDs
    const answeredQuestionIds = allResponses.map(r => r.question.id);

    // Find next unanswered question based on dependencies
    const nextQuestion = await this.findNextQuestion(
      activeQuestions,
      answeredQuestionIds,
      allResponses
    );

    if (nextQuestion) {
      return {
        question: nextQuestion,
        isGenerated: false,
        reason: 'Found next question in sequence',
        sessionComplete: false,
      };
    }

    // Check if we should generate a dynamic question
    const shouldGenerate = await this.shouldGenerateDynamicQuestion(
      session,
      allResponses,
      userProfile
    );

    if (shouldGenerate) {
      const generated = await this.generateDynamicQuestion({
        context,
        category: this.determineQuestionCategory(allResponses),
      });

      if (generated) {
        return {
          question: generated,
          isGenerated: true,
          reason: 'Generated dynamic question based on context',
          sessionComplete: false,
        };
      }
    }

    // Check if minimum questions have been answered
    const minQuestionsAnswered = allResponses.length >= this.getMinimumQuestions(userProfile);
    
    if (minQuestionsAnswered) {
      return {
        question: null,
        isGenerated: false,
        reason: 'All required questions completed',
        sessionComplete: true,
      };
    }

    // Generate a fallback question if needed
    const fallback = await this.generateFallbackQuestion(context);
    
    return {
      question: fallback,
      isGenerated: fallback !== null,
      reason: fallback ? 'Generated fallback question' : 'No more questions available',
      sessionComplete: !fallback,
    };
  }

  /**
   * Find the next question based on dependencies
   */
  private async findNextQuestion(
    questions: Question[],
    answeredIds: string[],
    responses: Array<{ question: Question; response: QuestionResponse }>
  ): Promise<Question | null> {
    for (const question of questions) {
      // Skip if already answered
      if (answeredIds.includes(question.id)) {
        continue;
      }

      // Check dependencies
      if (question.dependencies) {
        const deps = question.dependencies as any;
        if (!this.checkDependencies(deps, responses)) {
          continue;
        }
      }

      return question;
    }

    return null;
  }

  /**
   * Check if question dependencies are met
   */
  private checkDependencies(
    dependencies: any,
    responses: Array<{ question: Question; response: QuestionResponse }>
  ): boolean {
    if (!dependencies || !Array.isArray(dependencies)) {
      return true;
    }

    for (const dep of dependencies) {
      const response = responses.find(r => r.question.id === dep.questionId);
      
      if (!response) {
        return false; // Dependency not answered yet
      }

      if (!this.evaluateCondition(response.response.response, dep.condition)) {
        return false; // Condition not met
      }
    }

    return true;
  }

  /**
   * Evaluate a condition against a response
   */
  private evaluateCondition(responseValue: any, condition: any): boolean {
    if (!condition) return true;

    const { operator, value } = condition;
    
    // Handle JSON response values
    const actualValue = typeof responseValue === 'object' && responseValue.value !== undefined
      ? responseValue.value
      : responseValue;

    switch (operator) {
      case 'equals':
        return actualValue === value;
      
      case 'not_equals':
        return actualValue !== value;
      
      case 'contains':
        return String(actualValue).toLowerCase().includes(String(value).toLowerCase());
      
      case 'gt':
        return Number(actualValue) > Number(value);
      
      case 'lt':
        return Number(actualValue) < Number(value);
      
      case 'gte':
        return Number(actualValue) >= Number(value);
      
      case 'lte':
        return Number(actualValue) <= Number(value);
      
      case 'in':
        return Array.isArray(value) && value.includes(actualValue);
      
      default:
        return true;
    }
  }

  /**
   * Determine if a dynamic question should be generated
   */
  private async shouldGenerateDynamicQuestion(
    session: QuestionnaireSession,
    responses: Array<{ question: Question; response: QuestionResponse }>,
    userProfile: UserProfile
  ): Promise<boolean> {
    // Don't generate if AI is disabled
    if (process.env.ENABLE_AI_QUESTIONNAIRE !== 'true') {
      return false;
    }

    // Check response patterns for opportunities
    const lastThreeResponses = responses.slice(-3);
    
    // Generate if user is providing detailed responses
    const hasDetailedResponses = lastThreeResponses.some(r => {
      const response = r.response.response as any;
      const text = response.text || response.value || '';
      return typeof text === 'string' && text.length > 100;
    });

    // Generate if we're in a specific topic area
    const inSpecificTopic = responses.length > 5 && responses.length % 3 === 0;

    // Generate based on user profile preferences
    const userPrefersDynamic = (userProfile.preferences as any)?.dynamicQuestions === true;

    return hasDetailedResponses || inSpecificTopic || userPrefersDynamic;
  }

  /**
   * Generate a dynamic question using AI
   */
  async generateDynamicQuestion(request: QuestionGenerationRequest): Promise<Question | null> {
    try {
      const { context, category, specificTopic, questionType } = request;
      
      // Prepare context for AI
      const previousResponses = context.allResponses.slice(-5).map(r => ({
        question: r.question.text,
        answer: this.formatResponseForAI(r.response.response),
      }));

      // Process template
      const processedPrompt = await this.promptService.processTemplate(
        'follow_up_question',
        {
          industry: context.userProfile.industry || undefined,
          role: context.userProfile.role || undefined,
          currentQuestion: context.allResponses[context.allResponses.length - 1]?.question.text,
          previousResponses,
          customVariables: {
            category,
            specificTopic,
            questionType,
          },
        },
        context.userProfile
      );

      // Generate question with Claude
      const response = await this.claudeService.generate({
        messages: [
          {
            role: 'user',
            content: processedPrompt.prompt,
          },
        ],
        maxTokens: 500,
        temperature: 0.7,
      });

      // Parse AI response
      const generatedData = this.parseAIResponse(response.content);
      
      if (!generatedData || !generatedData.text) {
        throw new Error('Invalid AI response format');
      }

      // Create question in database
      const question = await this.prisma.question.create({
        data: {
          text: generatedData.text,
          type: generatedData.type || 'TEXT',
          category: category || 'dynamic',
          aiPrompt: processedPrompt.prompt,
          metadata: {
            generated: true,
            sessionId: context.session.id,
            rationale: generatedData.rationale,
            templateUsed: processedPrompt.metadata.templateName,
          },
          required: false,
          active: true,
        },
      });

      // Log AI interaction
      await this.prisma.aIInteraction.create({
        data: {
          sessionId: context.session.id,
          templateId: processedPrompt.metadata.templateId,
          prompt: processedPrompt.prompt,
          response: response.content,
          model: process.env.ANTHROPIC_MODEL || 'claude-3-5-sonnet',
          tokens: response.usage?.totalTokens,
          latencyMs: 0, // Would need to track this
        },
      });

      return question;
    } catch (error) {
      console.error('Error generating dynamic question:', error);
      return null;
    }
  }

  /**
   * Generate a fallback question
   */
  private async generateFallbackQuestion(context: RoutingContext): Promise<Question | null> {
    // Try to find a generic question that hasn't been asked
    const genericQuestions = await this.prisma.question.findMany({
      where: {
        active: true,
        category: 'general',
        id: {
          notIn: context.allResponses.map(r => r.question.id),
        },
      },
      take: 1,
    });

    if (genericQuestions.length > 0) {
      return genericQuestions[0];
    }

    // Generate a simple closing question
    return await this.generateDynamicQuestion({
      context,
      category: 'closing',
      questionType: 'TEXT',
    });
  }

  /**
   * Format response for AI consumption
   */
  private formatResponseForAI(response: any): string {
    if (typeof response === 'string') {
      return response;
    }
    
    if (typeof response === 'object') {
      if (response.text) return response.text;
      if (response.value) return String(response.value);
      if (response.selected) return response.selected.join(', ');
      return JSON.stringify(response);
    }
    
    return String(response);
  }

  /**
   * Parse AI response into structured data
   */
  private parseAIResponse(content: string): any {
    try {
      // Try to extract JSON from the response
      const jsonMatch = content.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        return JSON.parse(jsonMatch[0]);
      }
      
      // Fallback: create a simple text question
      return {
        text: content.trim(),
        type: 'TEXT',
      };
    } catch (error) {
      console.error('Error parsing AI response:', error);
      return null;
    }
  }

  /**
   * Determine question category based on responses
   */
  private determineQuestionCategory(
    responses: Array<{ question: Question; response: QuestionResponse }>
  ): string {
    if (responses.length < 3) return 'profile';
    if (responses.length < 6) return 'goals';
    if (responses.length < 10) return 'challenges';
    if (responses.length < 15) return 'strategy';
    return 'details';
  }

  /**
   * Get minimum number of questions based on user profile
   */
  private getMinimumQuestions(userProfile: UserProfile): number {
    const baseQuestions = 10;
    
    // Adjust based on user preferences
    const preferences = userProfile.preferences as any;
    if (preferences?.questionnaireLength === 'short') return 5;
    if (preferences?.questionnaireLength === 'long') return 20;
    
    // Adjust based on tech comfort
    if (userProfile.techComfortLevel && userProfile.techComfortLevel < 5) {
      return baseQuestions - 2;
    }
    
    return baseQuestions;
  }

  /**
   * Skip to a specific question
   */
  async skipToQuestion(
    sessionId: string,
    targetQuestionId: string
  ): Promise<Question | null> {
    const question = await this.prisma.question.findUnique({
      where: { id: targetQuestionId },
    });

    if (question && question.active) {
      // Update session to track the skip
      await this.prisma.questionnaireSession.update({
        where: { id: sessionId },
        data: {
          sessionMetadata: {
            lastSkip: {
              to: targetQuestionId,
              at: new Date().toISOString(),
            },
          },
        },
      });

      return question;
    }

    return null;
  }

  /**
   * Mark session as complete
   */
  async completeSession(sessionId: string): Promise<void> {
    await this.prisma.questionnaireSession.update({
      where: { id: sessionId },
      data: {
        status: 'COMPLETED',
        completedAt: new Date(),
        completionRate: 1.0,
      },
    });
  }

  /**
   * Calculate session progress
   */
  async calculateProgress(
    session: QuestionnaireSession,
    answeredCount: number
  ): Promise<number> {
    const totalQuestions = session.totalQuestions || 10;
    return Math.min(answeredCount / totalQuestions, 1.0);
  }

  /**
   * Get question recommendations based on industry/role
   */
  async getQuestionRecommendations(
    userProfile: UserProfile
  ): Promise<Question[]> {
    const recommendations = await this.prisma.question.findMany({
      where: {
        active: true,
        OR: [
          {
            metadata: {
              path: ['industries'],
              array_contains: userProfile.industry,
            },
          },
          {
            metadata: {
              path: ['roles'],
              array_contains: userProfile.role,
            },
          },
        ],
      },
      take: 5,
    });

    return recommendations;
  }
}