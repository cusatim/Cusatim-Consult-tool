/**
 * Question Routing and Response Tracking Service
 * Manages intelligent question selection, routing logic, and response tracking
 */

import { prisma } from '../../prisma';
import { ClaudeService } from './claude.service';
import { SessionContextService } from '../context/session-context.service';
import { PromptTemplateService } from '../templates/prompt-template.service';
import type { 
  Question,
  QuestionResponse,
  QuestionnaireSession,
  QuestionType,
  UserProfile
} from '@prisma/client';

export interface QuestionDependency {
  questionId: string;
  condition: 'answered' | 'skipped' | 'value_equals' | 'value_contains' | 'value_greater' | 'value_less';
  value?: any;
}

export interface QuestionRoutingRule {
  priority: number;
  conditions: Array<{
    field: string;
    operator: string;
    value: any;
  }>;
  action: 'show' | 'skip' | 'generate';
  targetQuestionId?: string;
  generationPrompt?: string;
}

export interface NextQuestionResult {
  question: Question | null;
  isGenerated: boolean;
  reason: string;
  sessionComplete: boolean;
  metadata?: Record<string, any>;
}

export interface ResponseValidation {
  isValid: boolean;
  errors: string[];
  warnings: string[];
  suggestions?: string[];
}

export class QuestionRoutingService {
  private claudeService: ClaudeService;
  private contextService: SessionContextService;
  private templateService: PromptTemplateService;

  constructor() {
    this.claudeService = new ClaudeService();
    this.contextService = new SessionContextService();
    this.templateService = new PromptTemplateService();
  }

  /**
   * Get the next question for a session
   */
  async getNextQuestion(sessionId: string): Promise<NextQuestionResult> {
    try {
      // Get session with responses
      const session = await prisma.questionnaireSession.findUnique({
        where: { id: sessionId },
        include: {
          responses: {
            include: { question: true }
          },
          userProfile: true
        }
      });

      if (!session) {
        throw new Error(`Session not found: ${sessionId}`);
      }

      // Check if session is complete
      if (session.status === 'COMPLETED') {
        return {
          question: null,
          isGenerated: false,
          reason: 'Session already completed',
          sessionComplete: true
        };
      }

      // Get answered question IDs
      const answeredQuestionIds = session.responses.map(r => r.questionId);

      // Get context for intelligent routing
      const context = await this.contextService.getSessionContext(sessionId);

      // Try to get next question from predefined questions
      const nextQuestion = await this.selectNextQuestion(
        session,
        answeredQuestionIds,
        context
      );

      if (nextQuestion) {
        // Update session progress
        await this.updateSessionProgress(sessionId, session.responses.length + 1);
        
        return {
          question: nextQuestion,
          isGenerated: false,
          reason: 'Selected from question bank',
          sessionComplete: false,
          metadata: {
            questionNumber: session.currentQuestionIndex + 1,
            totalQuestions: session.totalQuestions
          }
        };
      }

      // Generate a dynamic question if no suitable predefined question
      const generatedQuestion = await this.generateDynamicQuestion(
        session,
        context
      );

      if (generatedQuestion) {
        return {
          question: generatedQuestion,
          isGenerated: true,
          reason: 'Dynamically generated based on context',
          sessionComplete: false,
          metadata: {
            questionNumber: session.currentQuestionIndex + 1,
            isAIGenerated: true
          }
        };
      }

      // No more questions - complete session
      await this.completeSession(sessionId);
      
      return {
        question: null,
        isGenerated: false,
        reason: 'All relevant questions answered',
        sessionComplete: true
      };
    } catch (error) {
      console.error('Error getting next question:', error);
      throw error;
    }
  }

  /**
   * Select next question from question bank
   */
  private async selectNextQuestion(
    session: QuestionnaireSession & { 
      userProfile: UserProfile;
      responses: Array<QuestionResponse & { question: Question }>;
    },
    answeredQuestionIds: string[],
    context: any
  ): Promise<Question | null> {
    // Get active questions not yet answered
    const availableQuestions = await prisma.question.findMany({
      where: {
        active: true,
        id: {
          notIn: answeredQuestionIds
        }
      },
      orderBy: [
        { order: 'asc' },
        { createdAt: 'asc' }
      ]
    });

    if (availableQuestions.length === 0) {
      return null;
    }

    // Apply routing rules
    for (const question of availableQuestions) {
      const shouldShow = await this.evaluateQuestionDependencies(
        question,
        session.responses
      );

      if (shouldShow) {
        // Check if question is relevant based on context
        const relevance = await this.calculateQuestionRelevance(
          question,
          context,
          session.userProfile
        );

        if (relevance > 0.5) {
          return question;
        }
      }
    }

    // Return first available question if no specific routing applies
    return availableQuestions[0];
  }

  /**
   * Evaluate question dependencies
   */
  private async evaluateQuestionDependencies(
    question: Question,
    responses: Array<QuestionResponse & { question: Question }>
  ): Promise<boolean> {
    if (!question.dependencies) {
      return true;
    }

    const dependencies = question.dependencies as QuestionDependency[];
    
    for (const dep of dependencies) {
      const response = responses.find(r => r.questionId === dep.questionId);
      
      switch (dep.condition) {
        case 'answered':
          if (!response) return false;
          break;
          
        case 'skipped':
          if (response) return false;
          break;
          
        case 'value_equals':
          if (!response || response.response !== dep.value) return false;
          break;
          
        case 'value_contains':
          if (!response) return false;
          const responseStr = JSON.stringify(response.response);
          if (!responseStr.includes(dep.value)) return false;
          break;
          
        case 'value_greater':
          if (!response || Number(response.response) <= Number(dep.value)) return false;
          break;
          
        case 'value_less':
          if (!response || Number(response.response) >= Number(dep.value)) return false;
          break;
      }
    }

    return true;
  }

  /**
   * Calculate question relevance based on context
   */
  private async calculateQuestionRelevance(
    question: Question,
    context: any,
    userProfile: UserProfile
  ): Promise<number> {
    let relevance = 0.5; // Base relevance

    // Check category match
    if (question.category) {
      // Industry match
      if (userProfile.industry && 
          question.category.toLowerCase().includes(userProfile.industry.toLowerCase())) {
        relevance += 0.2;
      }

      // Role match
      if (userProfile.role && 
          question.category.toLowerCase().includes(userProfile.role.toLowerCase())) {
        relevance += 0.2;
      }
    }

    // Check theme relevance
    if (context.themes && context.themes.length > 0) {
      const questionText = question.text.toLowerCase();
      for (const theme of context.themes) {
        if (questionText.includes(theme.toLowerCase())) {
          relevance += 0.1;
        }
      }
    }

    // Adjust based on tech comfort for technical questions
    if (question.metadata) {
      const metadata = question.metadata as any;
      if (metadata.isTechnical && userProfile.techComfortLevel) {
        if (userProfile.techComfortLevel < 5 && metadata.techLevel === 'advanced') {
          relevance -= 0.3;
        } else if (userProfile.techComfortLevel > 7 && metadata.techLevel === 'basic') {
          relevance -= 0.2;
        }
      }
    }

    return Math.max(0, Math.min(1, relevance)); // Clamp between 0 and 1
  }

  /**
   * Generate a dynamic question using AI
   */
  private async generateDynamicQuestion(
    session: QuestionnaireSession & { userProfile: UserProfile },
    context: any
  ): Promise<Question | null> {
    try {
      // Compile prompt template
      const prompt = await this.templateService.compileTemplate(
        'question-generation',
        {
          sessionId: session.id,
          questionNumber: session.currentQuestionIndex + 1,
          contextSummary: JSON.stringify(context)
        },
        session.userProfile,
        session
      );

      // Generate question using Claude
      const response = await this.claudeService.generateQuestion(
        context,
        session.userProfile.industry || undefined,
        'contextual'
      );

      // Create question in database
      const question = await prisma.question.create({
        data: {
          text: response.question,
          type: this.inferQuestionType(response.question),
          category: session.userProfile.industry || 'general',
          aiPrompt: prompt.prompt,
          metadata: response.metadata,
          active: true,
          required: false
        }
      });

      // Log AI interaction
      await prisma.aIInteraction.create({
        data: {
          sessionId: session.id,
          templateId: prompt.templateId,
          prompt: prompt.prompt,
          response: response.question,
          model: 'claude-3-5-sonnet',
          metadata: response.metadata
        }
      });

      return question;
    } catch (error) {
      console.error('Error generating dynamic question:', error);
      return null;
    }
  }

  /**
   * Infer question type from question text
   */
  private inferQuestionType(questionText: string): QuestionType {
    const text = questionText.toLowerCase();
    
    if (text.includes('yes or no') || text.includes('true or false')) {
      return 'BOOLEAN';
    }
    if (text.includes('scale of') || text.includes('rate')) {
      return 'SCALE';
    }
    if (text.includes('choose') || text.includes('select')) {
      if (text.includes('multiple') || text.includes('all that apply')) {
        return 'MULTIPLE_CHOICE';
      }
      return 'SINGLE_CHOICE';
    }
    if (text.includes('when') || text.includes('date')) {
      return 'DATE';
    }
    if (text.includes('how many') || text.includes('number')) {
      return 'NUMBER';
    }
    if (text.includes('upload') || text.includes('attach')) {
      return 'FILE_UPLOAD';
    }
    
    return 'TEXT';
  }

  /**
   * Submit and validate a response
   */
  async submitResponse(
    sessionId: string,
    questionId: string,
    response: any,
    metadata?: Record<string, any>
  ): Promise<QuestionResponse> {
    // Validate response
    const validation = await this.validateResponse(questionId, response);
    
    if (!validation.isValid) {
      throw new Error(`Invalid response: ${validation.errors.join(', ')}`);
    }

    // Check if response already exists
    const existingResponse = await prisma.questionResponse.findUnique({
      where: {
        sessionId_questionId: {
          sessionId,
          questionId
        }
      }
    });

    let questionResponse: QuestionResponse;

    if (existingResponse) {
      // Update existing response
      questionResponse = await prisma.questionResponse.update({
        where: { id: existingResponse.id },
        data: {
          response,
          metadata: metadata || existingResponse.metadata,
          updatedAt: new Date()
        }
      });
    } else {
      // Create new response
      questionResponse = await prisma.questionResponse.create({
        data: {
          sessionId,
          questionId,
          response,
          metadata
        }
      });
    }

    // Update session context
    const question = await prisma.question.findUnique({
      where: { id: questionId }
    });
    
    if (question) {
      await this.contextService.updateContext(sessionId, {
        questionId,
        question: question.text,
        answer: response
      });
    }

    // Update session progress
    await this.updateSessionProgress(sessionId);

    return questionResponse;
  }

  /**
   * Validate a response
   */
  private async validateResponse(
    questionId: string,
    response: any
  ): Promise<ResponseValidation> {
    const question = await prisma.question.findUnique({
      where: { id: questionId }
    });

    if (!question) {
      return {
        isValid: false,
        errors: ['Question not found'],
        warnings: []
      };
    }

    const errors: string[] = [];
    const warnings: string[] = [];
    const suggestions: string[] = [];

    // Check required
    if (question.required && !response) {
      errors.push('This question is required');
    }

    // Type-specific validation
    switch (question.type) {
      case 'TEXT':
        if (typeof response !== 'string') {
          errors.push('Response must be text');
        } else if (response.length > 5000) {
          errors.push('Response is too long (max 5000 characters)');
        } else if (response.length < 3 && question.required) {
          warnings.push('Response seems too short');
        }
        break;

      case 'NUMBER':
        if (isNaN(Number(response))) {
          errors.push('Response must be a number');
        }
        break;

      case 'BOOLEAN':
        if (typeof response !== 'boolean') {
          errors.push('Response must be true or false');
        }
        break;

      case 'DATE':
        if (!Date.parse(response)) {
          errors.push('Response must be a valid date');
        }
        break;

      case 'SINGLE_CHOICE':
      case 'MULTIPLE_CHOICE':
        if (question.metadata) {
          const options = (question.metadata as any).options;
          if (options) {
            if (question.type === 'SINGLE_CHOICE') {
              if (!options.includes(response)) {
                errors.push('Invalid option selected');
              }
            } else {
              if (!Array.isArray(response)) {
                errors.push('Response must be an array');
              } else if (!response.every(r => options.includes(r))) {
                errors.push('Invalid options selected');
              }
            }
          }
        }
        break;

      case 'SCALE':
        const num = Number(response);
        if (isNaN(num)) {
          errors.push('Response must be a number');
        } else if (question.metadata) {
          const meta = question.metadata as any;
          if (meta.min !== undefined && num < meta.min) {
            errors.push(`Value must be at least ${meta.min}`);
          }
          if (meta.max !== undefined && num > meta.max) {
            errors.push(`Value must be at most ${meta.max}`);
          }
        }
        break;
    }

    return {
      isValid: errors.length === 0,
      errors,
      warnings,
      suggestions
    };
  }

  /**
   * Skip a question
   */
  async skipQuestion(sessionId: string, questionId: string): Promise<NextQuestionResult> {
    // Record skipped question in metadata
    const session = await prisma.questionnaireSession.findUnique({
      where: { id: sessionId }
    });

    if (!session) {
      throw new Error('Session not found');
    }

    const metadata = (session.sessionMetadata as any) || {};
    if (!metadata.skippedQuestions) {
      metadata.skippedQuestions = [];
    }
    metadata.skippedQuestions.push({
      questionId,
      skippedAt: new Date()
    });

    await prisma.questionnaireSession.update({
      where: { id: sessionId },
      data: {
        sessionMetadata: metadata
      }
    });

    // Get next question
    return this.getNextQuestion(sessionId);
  }

  /**
   * Update session progress
   */
  private async updateSessionProgress(
    sessionId: string,
    nextQuestionIndex?: number
  ): Promise<void> {
    const session = await prisma.questionnaireSession.findUnique({
      where: { id: sessionId },
      include: {
        responses: true
      }
    });

    if (!session) return;

    const totalQuestions = session.totalQuestions || 20; // Default to 20 questions
    const answeredQuestions = session.responses.length;
    const completionRate = (answeredQuestions / totalQuestions) * 100;

    await prisma.questionnaireSession.update({
      where: { id: sessionId },
      data: {
        currentQuestionIndex: nextQuestionIndex || session.currentQuestionIndex + 1,
        completionRate,
        updatedAt: new Date()
      }
    });
  }

  /**
   * Complete a session
   */
  private async completeSession(sessionId: string): Promise<void> {
    await prisma.questionnaireSession.update({
      where: { id: sessionId },
      data: {
        status: 'COMPLETED',
        completionRate: 100,
        completedAt: new Date()
      }
    });

    // Clear session from cache
    this.contextService.clearSessionCache(sessionId);
  }

  /**
   * Get session response analytics
   */
  async getSessionAnalytics(sessionId: string): Promise<{
    totalQuestions: number;
    answeredQuestions: number;
    skippedQuestions: number;
    averageResponseTime: number;
    completionRate: number;
    responsesByType: Record<string, number>;
  }> {
    const session = await prisma.questionnaireSession.findUnique({
      where: { id: sessionId },
      include: {
        responses: {
          include: { question: true }
        }
      }
    });

    if (!session) {
      throw new Error('Session not found');
    }

    const metadata = (session.sessionMetadata as any) || {};
    const skippedQuestions = metadata.skippedQuestions?.length || 0;

    // Calculate average response time
    let totalResponseTime = 0;
    for (let i = 1; i < session.responses.length; i++) {
      const timeDiff = session.responses[i].createdAt.getTime() - 
                      session.responses[i-1].createdAt.getTime();
      totalResponseTime += timeDiff;
    }
    const averageResponseTime = session.responses.length > 1 
      ? totalResponseTime / (session.responses.length - 1) 
      : 0;

    // Count responses by type
    const responsesByType: Record<string, number> = {};
    for (const response of session.responses) {
      const type = response.question.type;
      responsesByType[type] = (responsesByType[type] || 0) + 1;
    }

    return {
      totalQuestions: session.totalQuestions || 0,
      answeredQuestions: session.responses.length,
      skippedQuestions,
      averageResponseTime: Math.round(averageResponseTime / 1000), // Convert to seconds
      completionRate: session.completionRate,
      responsesByType
    };
  }
}

// Export singleton instance
export const questionRoutingService = new QuestionRoutingService();