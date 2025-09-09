/**
 * AI Session Context Management Service
 * Preserves and manages context across questionnaire sessions
 * Handles state management, context windows, and session recovery
 */

import { prisma } from '../../prisma';
import type { 
  QuestionnaireSession, 
  QuestionResponse,
  UserProfile,
  Question
} from '@prisma/client';

export interface SessionContext {
  sessionId: string;
  userProfile: Partial<UserProfile>;
  responses: Array<{
    questionId: string;
    question: string;
    answer: any;
    timestamp: Date;
    confidence?: number;
  }>;
  themes: string[];
  entities: Record<string, string[]>;
  currentTopic?: string;
  nextQuestionHints: string[];
  metadata: Record<string, any>;
}

export interface ContextWindow {
  messages: Array<{
    role: 'user' | 'assistant' | 'system';
    content: string;
    timestamp: Date;
  }>;
  tokenCount: number;
  maxTokens: number;
}

export interface ContextSummary {
  mainThemes: string[];
  userGoals: string[];
  challenges: string[];
  preferences: Record<string, any>;
  recommendations: string[];
  completionStatus: {
    totalQuestions: number;
    answeredQuestions: number;
    skippedQuestions: number;
    completionRate: number;
  };
}

export class SessionContextService {
  private contextCache: Map<string, SessionContext> = new Map();
  private maxContextWindowSize: number = parseInt(process.env.AI_CONTEXT_WINDOW_SIZE || '100000');
  
  /**
   * Initialize or retrieve session context
   */
  async getSessionContext(sessionId: string): Promise<SessionContext> {
    // Check cache first
    if (this.contextCache.has(sessionId)) {
      return this.contextCache.get(sessionId)!;
    }

    // Load from database
    const session = await prisma.questionnaireSession.findUnique({
      where: { id: sessionId },
      include: {
        userProfile: true,
        responses: {
          include: {
            question: true
          },
          orderBy: {
            createdAt: 'asc'
          }
        }
      }
    });

    if (!session) {
      throw new Error(`Session not found: ${sessionId}`);
    }

    // Build context from session data
    const context = await this.buildContext(session);
    
    // Cache the context
    this.contextCache.set(sessionId, context);
    
    return context;
  }

  /**
   * Build context from session data
   */
  private async buildContext(
    session: QuestionnaireSession & {
      userProfile: UserProfile;
      responses: Array<QuestionResponse & { question: Question }>;
    }
  ): Promise<SessionContext> {
    const aiContext = session.aiContext as Record<string, any> || {};
    
    // Extract themes and entities from existing context
    const themes = aiContext.themes || [];
    const entities = aiContext.entities || {};
    
    // Format responses for context
    const formattedResponses = session.responses.map(r => ({
      questionId: r.questionId,
      question: r.question.text,
      answer: r.response,
      timestamp: r.createdAt,
      confidence: r.confidence || undefined
    }));

    // Build context object
    const context: SessionContext = {
      sessionId: session.id,
      userProfile: {
        industry: session.userProfile.industry || undefined,
        role: session.userProfile.role || undefined,
        organizationSize: session.userProfile.organizationSize || undefined,
        techComfortLevel: session.userProfile.techComfortLevel || undefined,
        riskTolerance: session.userProfile.riskTolerance || undefined,
        primaryGoals: session.userProfile.primaryGoals,
        challenges: session.userProfile.challenges
      },
      responses: formattedResponses,
      themes,
      entities,
      currentTopic: aiContext.currentTopic,
      nextQuestionHints: aiContext.nextQuestionHints || [],
      metadata: {
        startedAt: session.startedAt,
        lastUpdated: session.updatedAt,
        completionRate: session.completionRate,
        currentQuestionIndex: session.currentQuestionIndex,
        ...aiContext.metadata
      }
    };

    return context;
  }

  /**
   * Update session context with new response
   */
  async updateContext(
    sessionId: string,
    response: {
      questionId: string;
      question: string;
      answer: any;
      confidence?: number;
    }
  ): Promise<SessionContext> {
    const context = await this.getSessionContext(sessionId);
    
    // Add new response
    context.responses.push({
      ...response,
      timestamp: new Date()
    });

    // Extract themes and entities from new response
    const extracted = this.extractThemesAndEntities(response.answer);
    
    // Update themes (deduplicate)
    context.themes = Array.from(new Set([...context.themes, ...extracted.themes]));
    
    // Merge entities
    for (const [key, values] of Object.entries(extracted.entities)) {
      if (!context.entities[key]) {
        context.entities[key] = [];
      }
      context.entities[key] = Array.from(new Set([...context.entities[key], ...values]));
    }

    // Update metadata
    context.metadata.lastResponseAt = new Date();
    context.metadata.totalResponses = context.responses.length;

    // Persist to database
    await this.persistContext(sessionId, context);
    
    // Update cache
    this.contextCache.set(sessionId, context);
    
    return context;
  }

  /**
   * Extract themes and entities from response
   */
  private extractThemesAndEntities(answer: any): {
    themes: string[];
    entities: Record<string, string[]>;
  } {
    const themes: string[] = [];
    const entities: Record<string, string[]> = {};

    // Convert answer to string for analysis
    const text = typeof answer === 'string' 
      ? answer 
      : JSON.stringify(answer);

    // Extract potential themes (simplified - in production, use NLP)
    const themeKeywords = [
      'efficiency', 'cost', 'security', 'scalability', 'automation',
      'integration', 'compliance', 'performance', 'reliability', 'innovation'
    ];
    
    for (const keyword of themeKeywords) {
      if (text.toLowerCase().includes(keyword)) {
        themes.push(keyword);
      }
    }

    // Extract entities (simplified - in production, use NER)
    // Technologies
    const techPattern = /\b(AWS|Azure|GCP|Docker|Kubernetes|React|Node\.js|Python|Java)\b/gi;
    const technologies = text.match(techPattern) || [];
    if (technologies.length > 0) {
      entities.technologies = Array.from(new Set(technologies));
    }

    // Numbers/Metrics
    const numberPattern = /\b\d+(?:\.\d+)?(?:\s*(?:%|GB|MB|ms|users?|employees?|years?))\b/gi;
    const numbers = text.match(numberPattern) || [];
    if (numbers.length > 0) {
      entities.metrics = numbers;
    }

    return { themes, entities };
  }

  /**
   * Build context window for Claude API
   */
  async buildContextWindow(
    sessionId: string,
    includeSystemPrompt = true
  ): Promise<ContextWindow> {
    const context = await this.getSessionContext(sessionId);
    const messages: ContextWindow['messages'] = [];
    let tokenCount = 0;

    // Add system prompt if requested
    if (includeSystemPrompt) {
      const systemPrompt = this.generateSystemPrompt(context);
      messages.push({
        role: 'system',
        content: systemPrompt,
        timestamp: new Date()
      });
      tokenCount += this.estimateTokens(systemPrompt);
    }

    // Add conversation history (most recent first, then reverse)
    const recentResponses = context.responses.slice(-20); // Last 20 responses
    
    for (const response of recentResponses) {
      // User message (question + answer)
      const userMessage = `Question: ${response.question}\nAnswer: ${JSON.stringify(response.answer)}`;
      messages.push({
        role: 'user',
        content: userMessage,
        timestamp: response.timestamp
      });
      tokenCount += this.estimateTokens(userMessage);

      // Check token limit
      if (tokenCount > this.maxContextWindowSize * 0.8) {
        break;
      }
    }

    return {
      messages,
      tokenCount,
      maxTokens: this.maxContextWindowSize
    };
  }

  /**
   * Generate system prompt based on context
   */
  private generateSystemPrompt(context: SessionContext): string {
    const parts = [
      'You are an AI assistant helping with a business questionnaire.',
      'The user has the following profile:',
      `- Industry: ${context.userProfile.industry || 'Not specified'}`,
      `- Role: ${context.userProfile.role || 'Not specified'}`,
      `- Organization Size: ${context.userProfile.organizationSize || 'Not specified'}`,
      `- Tech Comfort Level: ${context.userProfile.techComfortLevel || 'Medium'}/10`,
      `- Risk Tolerance: ${context.userProfile.riskTolerance || 'Medium'}/10`
    ];

    if (context.userProfile.primaryGoals?.length) {
      parts.push(`- Primary Goals: ${context.userProfile.primaryGoals.join(', ')}`);
    }

    if (context.userProfile.challenges?.length) {
      parts.push(`- Challenges: ${context.userProfile.challenges.join(', ')}`);
    }

    if (context.themes.length > 0) {
      parts.push(`\nIdentified themes from conversation: ${context.themes.join(', ')}`);
    }

    if (context.currentTopic) {
      parts.push(`\nCurrent topic of discussion: ${context.currentTopic}`);
    }

    parts.push('\nGenerate relevant, contextual questions that help achieve the user\'s goals.');
    parts.push('Ask one question at a time and make it specific and actionable.');

    return parts.join('\n');
  }

  /**
   * Estimate token count (simplified)
   */
  private estimateTokens(text: string): number {
    // Rough estimation: 1 token ≈ 4 characters
    return Math.ceil(text.length / 4);
  }

  /**
   * Generate context summary
   */
  async generateContextSummary(sessionId: string): Promise<ContextSummary> {
    const context = await this.getSessionContext(sessionId);
    
    // Analyze responses to extract goals and challenges
    const userGoals = this.extractGoals(context);
    const challenges = this.extractChallenges(context);
    const recommendations = this.generateRecommendations(context);

    // Calculate completion status
    const session = await prisma.questionnaireSession.findUnique({
      where: { id: sessionId },
      include: {
        responses: true
      }
    });

    const completionStatus = {
      totalQuestions: session?.totalQuestions || 0,
      answeredQuestions: session?.responses.length || 0,
      skippedQuestions: 0, // TODO: Track skipped questions
      completionRate: session?.completionRate || 0
    };

    return {
      mainThemes: context.themes,
      userGoals,
      challenges,
      preferences: context.userProfile.preferences || {},
      recommendations,
      completionStatus
    };
  }

  /**
   * Extract user goals from context
   */
  private extractGoals(context: SessionContext): string[] {
    const goals = [...(context.userProfile.primaryGoals || [])];
    
    // Extract additional goals from responses
    for (const response of context.responses) {
      if (response.question.toLowerCase().includes('goal') || 
          response.question.toLowerCase().includes('objective')) {
        // Add answer as potential goal
        if (typeof response.answer === 'string' && response.answer.length < 200) {
          goals.push(response.answer);
        }
      }
    }

    return Array.from(new Set(goals));
  }

  /**
   * Extract challenges from context
   */
  private extractChallenges(context: SessionContext): string[] {
    const challenges = [...(context.userProfile.challenges || [])];
    
    // Extract additional challenges from responses
    for (const response of context.responses) {
      if (response.question.toLowerCase().includes('challenge') || 
          response.question.toLowerCase().includes('problem') ||
          response.question.toLowerCase().includes('issue')) {
        // Add answer as potential challenge
        if (typeof response.answer === 'string' && response.answer.length < 200) {
          challenges.push(response.answer);
        }
      }
    }

    return Array.from(new Set(challenges));
  }

  /**
   * Generate recommendations based on context
   */
  private generateRecommendations(context: SessionContext): string[] {
    const recommendations: string[] = [];

    // Tech comfort-based recommendations
    if (context.userProfile.techComfortLevel && context.userProfile.techComfortLevel < 5) {
      recommendations.push('Consider starting with user-friendly, low-code solutions');
      recommendations.push('Prioritize solutions with strong customer support and documentation');
    } else if (context.userProfile.techComfortLevel && context.userProfile.techComfortLevel > 7) {
      recommendations.push('Explore advanced automation and API-first solutions');
      recommendations.push('Consider custom development for unique requirements');
    }

    // Risk tolerance-based recommendations
    if (context.userProfile.riskTolerance && context.userProfile.riskTolerance < 4) {
      recommendations.push('Focus on proven, stable solutions with strong track records');
      recommendations.push('Implement changes gradually with pilot programs');
    } else if (context.userProfile.riskTolerance && context.userProfile.riskTolerance > 7) {
      recommendations.push('Consider innovative, cutting-edge solutions');
      recommendations.push('Explore emerging technologies for competitive advantage');
    }

    // Theme-based recommendations
    if (context.themes.includes('scalability')) {
      recommendations.push('Ensure chosen solutions can grow with your business');
    }
    if (context.themes.includes('security')) {
      recommendations.push('Prioritize solutions with robust security features and compliance');
    }
    if (context.themes.includes('integration')) {
      recommendations.push('Choose solutions with strong API and integration capabilities');
    }

    return recommendations.slice(0, 5); // Return top 5 recommendations
  }

  /**
   * Persist context to database
   */
  private async persistContext(sessionId: string, context: SessionContext): Promise<void> {
    const aiContext = {
      themes: context.themes,
      entities: context.entities,
      currentTopic: context.currentTopic,
      nextQuestionHints: context.nextQuestionHints,
      metadata: context.metadata
    };

    await prisma.questionnaireSession.update({
      where: { id: sessionId },
      data: {
        aiContext,
        updatedAt: new Date()
      }
    });
  }

  /**
   * Clear session context from cache
   */
  clearSessionCache(sessionId: string): void {
    this.contextCache.delete(sessionId);
  }

  /**
   * Clear all cached contexts
   */
  clearAllCache(): void {
    this.contextCache.clear();
  }

  /**
   * Export session data for analysis
   */
  async exportSessionData(sessionId: string): Promise<Record<string, any>> {
    const context = await this.getSessionContext(sessionId);
    const summary = await this.generateContextSummary(sessionId);

    return {
      sessionId,
      exportedAt: new Date(),
      context,
      summary,
      responses: context.responses,
      metadata: {
        version: '1.0.0',
        format: 'json'
      }
    };
  }
}

// Export singleton instance
export const sessionContextService = new SessionContextService();