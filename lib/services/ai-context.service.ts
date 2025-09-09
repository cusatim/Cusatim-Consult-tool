/**
 * AI Context Preservation Service
 * Manages conversation context, session state, and memory across questionnaire interactions
 */

import { PrismaClient, QuestionnaireSession, QuestionResponse, UserProfile, AIInteraction } from '@prisma/client';
import { ClaudeMessage } from './claude-api.service';

// Types
export interface SessionContext {
  sessionId: string;
  userProfile: UserProfile;
  conversationHistory: ConversationTurn[];
  keyInsights: string[];
  topics: string[];
  sentiment: 'positive' | 'neutral' | 'negative' | 'mixed';
  metadata: Record<string, any>;
}

export interface ConversationTurn {
  questionId: string;
  question: string;
  response: any;
  timestamp: Date;
  insights?: string[];
  tags?: string[];
  confidence?: number;
}

export interface ContextSummary {
  mainThemes: string[];
  userGoals: string[];
  challenges: string[];
  preferences: Record<string, any>;
  recommendations: string[];
}

export interface ContextWindow {
  messages: ClaudeMessage[];
  tokenCount: number;
  truncated: boolean;
}

/**
 * AI Context Service Class
 * Handles context preservation and management across AI interactions
 */
export class AIContextService {
  private prisma: PrismaClient;
  private contextCache: Map<string, SessionContext> = new Map();
  private maxContextSize: number;
  private contextTTL: number = 3600000; // 1 hour

  constructor(prisma: PrismaClient) {
    this.prisma = prisma;
    this.maxContextSize = parseInt(process.env.AI_CONTEXT_WINDOW_SIZE || '100000');
  }

  /**
   * Initialize or retrieve session context
   */
  async getSessionContext(sessionId: string): Promise<SessionContext> {
    // Check cache first
    if (this.contextCache.has(sessionId)) {
      return this.contextCache.get(sessionId)!;
    }

    // Load from database
    const session = await this.prisma.questionnaireSession.findUnique({
      where: { id: sessionId },
      include: {
        userProfile: true,
        responses: {
          include: {
            question: true,
          },
          orderBy: {
            createdAt: 'asc',
          },
        },
        aiInteractions: {
          orderBy: {
            createdAt: 'asc',
          },
        },
      },
    });

    if (!session) {
      throw new Error(`Session not found: ${sessionId}`);
    }

    // Build context from session data
    const context = await this.buildContext(session);
    
    // Cache the context
    this.cacheContext(sessionId, context);
    
    return context;
  }

  /**
   * Build context from session data
   */
  private async buildContext(
    session: QuestionnaireSession & {
      userProfile: UserProfile;
      responses: Array<QuestionResponse & { question: any }>;
      aiInteractions: AIInteraction[];
    }
  ): Promise<SessionContext> {
    const conversationHistory: ConversationTurn[] = session.responses.map(r => ({
      questionId: r.questionId,
      question: r.question.text,
      response: r.response,
      timestamp: r.createdAt,
      insights: (r.metadata as any)?.insights,
      tags: (r.metadata as any)?.tags,
      confidence: r.confidence || undefined,
    }));

    // Extract context from AI session data
    const aiContext = session.aiContext as any || {};
    
    return {
      sessionId: session.id,
      userProfile: session.userProfile,
      conversationHistory,
      keyInsights: aiContext.keyInsights || [],
      topics: aiContext.topics || [],
      sentiment: aiContext.sentiment || 'neutral',
      metadata: aiContext.metadata || {},
    };
  }

  /**
   * Update session context with new response
   */
  async updateContext(
    sessionId: string,
    newResponse: ConversationTurn,
    insights?: string[]
  ): Promise<SessionContext> {
    const context = await this.getSessionContext(sessionId);
    
    // Add new turn to history
    context.conversationHistory.push(newResponse);
    
    // Update insights
    if (insights && insights.length > 0) {
      context.keyInsights.push(...insights);
      // Deduplicate insights
      context.keyInsights = [...new Set(context.keyInsights)];
    }
    
    // Extract topics from response
    const topics = this.extractTopics(newResponse);
    if (topics.length > 0) {
      context.topics.push(...topics);
      context.topics = [...new Set(context.topics)];
    }
    
    // Update sentiment
    context.sentiment = this.analyzeSentiment(context.conversationHistory);
    
    // Persist to database
    await this.persistContext(sessionId, context);
    
    // Update cache
    this.cacheContext(sessionId, context);
    
    return context;
  }

  /**
   * Persist context to database
   */
  private async persistContext(sessionId: string, context: SessionContext): Promise<void> {
    const aiContext = {
      keyInsights: context.keyInsights,
      topics: context.topics,
      sentiment: context.sentiment,
      metadata: context.metadata,
      lastUpdated: new Date().toISOString(),
    };

    await this.prisma.questionnaireSession.update({
      where: { id: sessionId },
      data: {
        aiContext,
      },
    });
  }

  /**
   * Generate conversation context for AI
   */
  async generateAIContext(
    sessionId: string,
    includeFullHistory: boolean = false
  ): Promise<ContextWindow> {
    const context = await this.getSessionContext(sessionId);
    const messages: ClaudeMessage[] = [];
    
    // Add system context
    const systemContext = this.buildSystemContext(context);
    messages.push({
      role: 'assistant',
      content: systemContext,
    });
    
    // Add conversation history
    const historyToInclude = includeFullHistory 
      ? context.conversationHistory 
      : context.conversationHistory.slice(-10); // Last 10 turns
    
    for (const turn of historyToInclude) {
      messages.push({
        role: 'user',
        content: turn.question,
      });
      messages.push({
        role: 'assistant',
        content: this.formatResponse(turn.response),
      });
    }
    
    // Calculate token count (rough estimate)
    const tokenCount = this.estimateTokenCount(messages);
    
    // Truncate if needed
    if (tokenCount > this.maxContextSize) {
      return this.truncateContext(messages);
    }
    
    return {
      messages,
      tokenCount,
      truncated: false,
    };
  }

  /**
   * Build system context summary
   */
  private buildSystemContext(context: SessionContext): string {
    const profile = context.userProfile;
    
    return `Session Context Summary:
    
User Profile:
- Industry: ${profile.industry || 'Not specified'}
- Role: ${profile.role || 'Not specified'}
- Organization Size: ${profile.organizationSize || 'Not specified'}
- Tech Comfort: ${profile.techComfortLevel || 'Not specified'}/10
- Risk Tolerance: ${profile.riskTolerance || 'Not specified'}/10

Key Insights:
${context.keyInsights.length > 0 ? context.keyInsights.map(i => `- ${i}`).join('\n') : '- No insights yet'}

Topics Discussed:
${context.topics.length > 0 ? context.topics.join(', ') : 'None yet'}

Overall Sentiment: ${context.sentiment}

Goals: ${profile.primaryGoals.join(', ') || 'Not specified'}
Challenges: ${profile.challenges.join(', ') || 'Not specified'}`;
  }

  /**
   * Format response for AI consumption
   */
  private formatResponse(response: any): string {
    if (typeof response === 'string') {
      return response;
    }
    
    if (typeof response === 'object') {
      if (response.text) return response.text;
      if (response.value) return String(response.value);
      if (response.selected) return Array.isArray(response.selected) 
        ? response.selected.join(', ')
        : String(response.selected);
    }
    
    return JSON.stringify(response);
  }

  /**
   * Extract topics from a conversation turn
   */
  private extractTopics(turn: ConversationTurn): string[] {
    const topics: string[] = [];
    const text = `${turn.question} ${this.formatResponse(turn.response)}`.toLowerCase();
    
    // Define topic keywords
    const topicKeywords: Record<string, string[]> = {
      'technology': ['software', 'system', 'digital', 'tech', 'application', 'platform'],
      'process': ['workflow', 'procedure', 'process', 'operations', 'efficiency'],
      'strategy': ['strategy', 'planning', 'goals', 'objectives', 'vision'],
      'team': ['team', 'staff', 'employees', 'culture', 'collaboration'],
      'customer': ['customer', 'client', 'user', 'satisfaction', 'experience'],
      'finance': ['budget', 'cost', 'revenue', 'financial', 'investment'],
      'growth': ['growth', 'scale', 'expand', 'increase', 'develop'],
      'innovation': ['innovation', 'creative', 'new', 'transform', 'change'],
    };
    
    for (const [topic, keywords] of Object.entries(topicKeywords)) {
      if (keywords.some(keyword => text.includes(keyword))) {
        topics.push(topic);
      }
    }
    
    return topics;
  }

  /**
   * Analyze sentiment across conversation history
   */
  private analyzeSentiment(history: ConversationTurn[]): 'positive' | 'neutral' | 'negative' | 'mixed' {
    if (history.length === 0) return 'neutral';
    
    let positiveCount = 0;
    let negativeCount = 0;
    
    for (const turn of history) {
      const text = this.formatResponse(turn.response).toLowerCase();
      
      // Simple sentiment analysis
      const positiveWords = ['good', 'great', 'excellent', 'happy', 'satisfied', 'success', 'improve', 'better'];
      const negativeWords = ['bad', 'poor', 'difficult', 'problem', 'issue', 'concern', 'worried', 'frustrated'];
      
      const hasPositive = positiveWords.some(word => text.includes(word));
      const hasNegative = negativeWords.some(word => text.includes(word));
      
      if (hasPositive) positiveCount++;
      if (hasNegative) negativeCount++;
    }
    
    const total = history.length;
    const positiveRatio = positiveCount / total;
    const negativeRatio = negativeCount / total;
    
    if (positiveRatio > 0.6) return 'positive';
    if (negativeRatio > 0.6) return 'negative';
    if (positiveRatio > 0.3 && negativeRatio > 0.3) return 'mixed';
    return 'neutral';
  }

  /**
   * Estimate token count for messages
   */
  private estimateTokenCount(messages: ClaudeMessage[]): number {
    let count = 0;
    for (const message of messages) {
      // Rough estimate: 1 token ≈ 4 characters
      count += Math.ceil(message.content.length / 4);
    }
    return count;
  }

  /**
   * Truncate context to fit within limits
   */
  private truncateContext(messages: ClaudeMessage[]): ContextWindow {
    const truncated: ClaudeMessage[] = [];
    let tokenCount = 0;
    const maxTokens = this.maxContextSize * 0.9; // Leave some buffer
    
    // Always include the system context (first message)
    if (messages.length > 0) {
      truncated.push(messages[0]);
      tokenCount += Math.ceil(messages[0].content.length / 4);
    }
    
    // Add messages from the end (most recent first)
    for (let i = messages.length - 1; i > 0; i--) {
      const messageTokens = Math.ceil(messages[i].content.length / 4);
      if (tokenCount + messageTokens <= maxTokens) {
        truncated.splice(1, 0, messages[i]); // Insert after system context
        tokenCount += messageTokens;
      } else {
        break;
      }
    }
    
    return {
      messages: truncated,
      tokenCount,
      truncated: true,
    };
  }

  /**
   * Generate context summary for document creation
   */
  async generateContextSummary(sessionId: string): Promise<ContextSummary> {
    const context = await this.getSessionContext(sessionId);
    
    // Analyze conversation to extract themes
    const mainThemes = this.extractMainThemes(context);
    const userGoals = this.extractGoals(context);
    const challenges = this.extractChallenges(context);
    const preferences = this.extractPreferences(context);
    const recommendations = this.generateRecommendations(context);
    
    return {
      mainThemes,
      userGoals,
      challenges,
      preferences,
      recommendations,
    };
  }

  /**
   * Extract main themes from context
   */
  private extractMainThemes(context: SessionContext): string[] {
    // Count topic frequency
    const topicCounts = new Map<string, number>();
    for (const topic of context.topics) {
      topicCounts.set(topic, (topicCounts.get(topic) || 0) + 1);
    }
    
    // Sort by frequency and return top themes
    return Array.from(topicCounts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([topic]) => topic);
  }

  /**
   * Extract user goals from context
   */
  private extractGoals(context: SessionContext): string[] {
    const goals: string[] = [...context.userProfile.primaryGoals];
    
    // Extract additional goals from responses
    for (const turn of context.conversationHistory) {
      const text = this.formatResponse(turn.response).toLowerCase();
      if (text.includes('goal') || text.includes('objective') || text.includes('aim')) {
        // Extract goal-related insights
        if (turn.insights) {
          goals.push(...turn.insights.filter(i => 
            i.toLowerCase().includes('goal') || 
            i.toLowerCase().includes('achieve')
          ));
        }
      }
    }
    
    return [...new Set(goals)];
  }

  /**
   * Extract challenges from context
   */
  private extractChallenges(context: SessionContext): string[] {
    const challenges: string[] = [...context.userProfile.challenges];
    
    // Extract additional challenges from responses
    for (const turn of context.conversationHistory) {
      const text = this.formatResponse(turn.response).toLowerCase();
      if (text.includes('challenge') || text.includes('problem') || text.includes('issue')) {
        if (turn.insights) {
          challenges.push(...turn.insights.filter(i => 
            i.toLowerCase().includes('challenge') || 
            i.toLowerCase().includes('problem')
          ));
        }
      }
    }
    
    return [...new Set(challenges)];
  }

  /**
   * Extract preferences from context
   */
  private extractPreferences(context: SessionContext): Record<string, any> {
    const preferences: Record<string, any> = {
      ...((context.userProfile.preferences as any) || {}),
    };
    
    // Extract preferences from conversation
    for (const turn of context.conversationHistory) {
      if (turn.tags && turn.tags.includes('preference')) {
        const response = turn.response;
        if (typeof response === 'object' && response.preference) {
          Object.assign(preferences, response.preference);
        }
      }
    }
    
    return preferences;
  }

  /**
   * Generate recommendations based on context
   */
  private generateRecommendations(context: SessionContext): string[] {
    const recommendations: string[] = [];
    
    // Generate based on tech comfort level
    if (context.userProfile.techComfortLevel && context.userProfile.techComfortLevel < 5) {
      recommendations.push('Consider phased technology adoption with comprehensive training');
    }
    
    // Generate based on organization size
    if (context.userProfile.organizationSize === 'small') {
      recommendations.push('Focus on scalable solutions that can grow with your organization');
    } else if (context.userProfile.organizationSize === 'large') {
      recommendations.push('Implement robust governance and change management processes');
    }
    
    // Generate based on risk tolerance
    if (context.userProfile.riskTolerance && context.userProfile.riskTolerance < 5) {
      recommendations.push('Prioritize proven solutions with strong support and documentation');
    }
    
    // Generate based on sentiment
    if (context.sentiment === 'negative' || context.sentiment === 'mixed') {
      recommendations.push('Address identified pain points before implementing new initiatives');
    }
    
    return recommendations;
  }

  /**
   * Cache context with TTL
   */
  private cacheContext(sessionId: string, context: SessionContext): void {
    this.contextCache.set(sessionId, context);
    
    // Set TTL for cache cleanup
    setTimeout(() => {
      this.contextCache.delete(sessionId);
    }, this.contextTTL);
  }

  /**
   * Clear context cache
   */
  clearCache(sessionId?: string): void {
    if (sessionId) {
      this.contextCache.delete(sessionId);
    } else {
      this.contextCache.clear();
    }
  }

  /**
   * Export context for analysis
   */
  async exportContext(sessionId: string): Promise<any> {
    const context = await this.getSessionContext(sessionId);
    const summary = await this.generateContextSummary(sessionId);
    
    return {
      sessionId,
      userProfile: {
        industry: context.userProfile.industry,
        role: context.userProfile.role,
        organizationSize: context.userProfile.organizationSize,
        techComfortLevel: context.userProfile.techComfortLevel,
        riskTolerance: context.userProfile.riskTolerance,
      },
      conversationHistory: context.conversationHistory.map(turn => ({
        question: turn.question,
        response: this.formatResponse(turn.response),
        timestamp: turn.timestamp,
        confidence: turn.confidence,
      })),
      analysis: {
        keyInsights: context.keyInsights,
        topics: context.topics,
        sentiment: context.sentiment,
      },
      summary,
      exportedAt: new Date().toISOString(),
    };
  }
}