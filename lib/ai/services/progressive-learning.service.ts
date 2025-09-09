/**
 * Progressive Learning Service
 * Implements AI that learns from user responses to improve question selection,
 * detect patterns, and build deeper understanding of organizational context
 */

import { claudeService } from './claude.service';
import { sessionContextService } from '../context/session-context.service';
import { prisma } from '../../prisma';
import type { QuestionnaireSession, UserProfile } from '@prisma/client';
import type { SessionContext } from '../context/session-context.service';

export interface ResponseAnalysis {
  quality: 'brief' | 'moderate' | 'detailed' | 'comprehensive';
  confidence: number;
  detectedThemes: string[];
  identifiedConcerns: string[];
  stakeholders: string[];
  emotionalTone: 'positive' | 'neutral' | 'concerned' | 'frustrated';
  clarityLevel: 'clear' | 'somewhat_clear' | 'unclear' | 'contradictory';
}

export interface PatternRecognition {
  recurringThemes: Array<{
    theme: string;
    frequency: number;
    sentiment: 'positive' | 'neutral' | 'negative';
  }>;
  concernPatterns: Array<{
    concern: string;
    severity: 'low' | 'medium' | 'high';
    relatedResponses: string[];
  }>;
  stakeholderDynamics: {
    champions: string[];
    skeptics: string[];
    neutralParties: string[];
    decisionMakers: string[];
  };
  organizationalReadiness: {
    score: number; // 0-100
    strengths: string[];
    gaps: string[];
    recommendations: string[];
  };
}

export interface LearningInsights {
  userLearningStyle: 'visual' | 'analytical' | 'practical' | 'conceptual';
  preferredDetailLevel: 'high-level' | 'balanced' | 'detailed';
  decisionMakingStyle: 'data-driven' | 'consensus-based' | 'intuitive' | 'hierarchical';
  riskApproach: 'risk-averse' | 'balanced' | 'risk-tolerant';
  changeReadiness: 'ready' | 'cautious' | 'resistant';
}

export interface ContextEvolution {
  initialUnderstanding: Record<string, any>;
  currentUnderstanding: Record<string, any>;
  knowledgeGaps: string[];
  validatedAssumptions: string[];
  invalidatedAssumptions: string[];
  emergentInsights: string[];
}

export class ProgressiveLearningService {
  /**
   * Analyze a single response for quality and content
   */
  async analyzeResponse(
    response: any,
    question: string,
    sessionId: string
  ): Promise<ResponseAnalysis> {
    const responseText = typeof response === 'string' 
      ? response 
      : JSON.stringify(response);
    
    // Analyze response quality
    const quality = this.assessResponseQuality(responseText);
    
    // Detect themes using AI
    const themes = await this.detectThemes(responseText, question);
    
    // Identify concerns
    const concerns = this.identifyConcerns(responseText);
    
    // Extract stakeholders
    const stakeholders = this.extractStakeholders(responseText);
    
    // Analyze emotional tone
    const emotionalTone = this.analyzeEmotionalTone(responseText);
    
    // Assess clarity
    const clarityLevel = this.assessClarity(responseText, question);
    
    // Calculate confidence based on multiple factors
    const confidence = this.calculateResponseConfidence(
      quality,
      clarityLevel,
      responseText.length
    );
    
    return {
      quality,
      confidence,
      detectedThemes: themes,
      identifiedConcerns: concerns,
      stakeholders,
      emotionalTone,
      clarityLevel
    };
  }

  /**
   * Recognize patterns across multiple responses
   */
  async recognizePatterns(sessionId: string): Promise<PatternRecognition> {
    const context = await sessionContextService.getSessionContext(sessionId);
    
    // Analyze recurring themes
    const recurringThemes = await this.analyzeRecurringThemes(context);
    
    // Identify concern patterns
    const concernPatterns = this.identifyConcernPatterns(context);
    
    // Map stakeholder dynamics
    const stakeholderDynamics = this.mapStakeholderDynamics(context);
    
    // Assess organizational readiness
    const organizationalReadiness = await this.assessOrganizationalReadiness(
      context,
      recurringThemes,
      concernPatterns
    );
    
    return {
      recurringThemes,
      concernPatterns,
      stakeholderDynamics,
      organizationalReadiness
    };
  }

  /**
   * Extract learning insights about the user
   */
  async extractLearningInsights(
    sessionId: string,
    userProfile: UserProfile
  ): Promise<LearningInsights> {
    const context = await sessionContextService.getSessionContext(sessionId);
    
    // Analyze response patterns to determine learning style
    const userLearningStyle = this.determineLearningStyle(context);
    
    // Assess preferred detail level
    const preferredDetailLevel = this.assessDetailPreference(context);
    
    // Identify decision-making style
    const decisionMakingStyle = this.identifyDecisionStyle(context, userProfile);
    
    // Evaluate risk approach
    const riskApproach = this.evaluateRiskApproach(context, userProfile);
    
    // Determine change readiness
    const changeReadiness = this.determineChangeReadiness(context);
    
    return {
      userLearningStyle,
      preferredDetailLevel,
      decisionMakingStyle,
      riskApproach,
      changeReadiness
    };
  }

  /**
   * Track context evolution over time
   */
  async trackContextEvolution(sessionId: string): Promise<ContextEvolution> {
    const session = await prisma.questionnaireSession.findUnique({
      where: { id: sessionId },
      include: {
        responses: {
          orderBy: { createdAt: 'asc' },
          include: { question: true }
        }
      }
    });
    
    if (!session || session.responses.length === 0) {
      return {
        initialUnderstanding: {},
        currentUnderstanding: {},
        knowledgeGaps: [],
        validatedAssumptions: [],
        invalidatedAssumptions: [],
        emergentInsights: []
      };
    }
    
    // Build initial understanding from first 3 responses
    const initialResponses = session.responses.slice(0, 3);
    const initialUnderstanding = this.buildUnderstanding(initialResponses);
    
    // Build current understanding from all responses
    const currentUnderstanding = this.buildUnderstanding(session.responses);
    
    // Identify knowledge gaps
    const knowledgeGaps = this.identifyKnowledgeGaps(session.responses);
    
    // Track assumption validation
    const { validated, invalidated } = this.trackAssumptions(
      initialUnderstanding,
      currentUnderstanding
    );
    
    // Extract emergent insights
    const emergentInsights = await this.extractEmergentInsights(
      session.responses,
      currentUnderstanding
    );
    
    return {
      initialUnderstanding,
      currentUnderstanding,
      knowledgeGaps,
      validatedAssumptions: validated,
      invalidatedAssumptions: invalidated,
      emergentInsights
    };
  }

  /**
   * Generate adaptive feedback based on learning
   */
  async generateAdaptiveFeedback(
    sessionId: string,
    latestResponse: any
  ): Promise<{
    feedback: string;
    encouragement: string;
    clarificationNeeded?: string;
    suggestedDirection: string;
  }> {
    const context = await sessionContextService.getSessionContext(sessionId);
    const patterns = await this.recognizePatterns(sessionId);
    
    // Generate contextual feedback
    const systemPrompt = `You are providing adaptive feedback to help guide a user through an AI implementation questionnaire.
    
Based on their responses, provide:
1. Acknowledgment of what they shared
2. Encouragement to continue
3. Any clarification needed
4. Suggested direction for exploration

Be empathetic, educational, and use first-principles thinking.`;

    const userMessage = `Latest response: ${JSON.stringify(latestResponse)}
    
Recurring themes: ${patterns.recurringThemes.map(t => t.theme).join(', ')}
Identified concerns: ${patterns.concernPatterns.map(c => c.concern).join(', ')}
Organizational readiness: ${patterns.organizationalReadiness.score}/100

Generate appropriate feedback.`;

    const response = await claudeService.sendMessage(
      [{ role: 'user', content: userMessage }],
      systemPrompt
    );
    
    // Parse response or use defaults
    try {
      const parsed = JSON.parse(response.content);
      return {
        feedback: parsed.feedback || 'Thank you for your response.',
        encouragement: parsed.encouragement || 'Your insights are valuable.',
        clarificationNeeded: parsed.clarification,
        suggestedDirection: parsed.direction || 'Let\'s explore this further.'
      };
    } catch {
      return {
        feedback: 'Thank you for sharing that insight.',
        encouragement: 'Your responses are helping build a comprehensive understanding.',
        suggestedDirection: 'Let\'s continue exploring your specific needs.'
      };
    }
  }

  /**
   * Assess response quality
   */
  private assessResponseQuality(response: string): ResponseAnalysis['quality'] {
    const length = response.length;
    const hasDetails = /\d+|\$|%|specific|example/i.test(response);
    const hasStructure = /first|second|third|however|therefore|because/i.test(response);
    
    if (length < 50) return 'brief';
    if (length < 150 && !hasDetails) return 'moderate';
    if (length < 300 || !hasStructure) return 'detailed';
    return 'comprehensive';
  }

  /**
   * Detect themes using AI
   */
  private async detectThemes(response: string, question: string): Promise<string[]> {
    // Quick keyword-based detection
    const themes: string[] = [];
    
    const themeKeywords = {
      efficiency: ['efficient', 'productivity', 'streamline', 'automate', 'time-saving'],
      security: ['security', 'privacy', 'protection', 'compliance', 'audit'],
      scalability: ['scale', 'growth', 'expand', 'volume', 'capacity'],
      integration: ['integrate', 'connect', 'api', 'system', 'workflow'],
      cost: ['cost', 'budget', 'expense', 'roi', 'investment'],
      innovation: ['innovate', 'transform', 'disrupt', 'cutting-edge', 'competitive'],
      quality: ['quality', 'accuracy', 'precision', 'error', 'mistake'],
      collaboration: ['team', 'collaborate', 'share', 'together', 'coordinate']
    };
    
    const lowerResponse = response.toLowerCase();
    
    for (const [theme, keywords] of Object.entries(themeKeywords)) {
      if (keywords.some(keyword => lowerResponse.includes(keyword))) {
        themes.push(theme);
      }
    }
    
    return themes;
  }

  /**
   * Identify concerns in response
   */
  private identifyConcerns(response: string): string[] {
    const concerns: string[] = [];
    
    const concernIndicators = {
      'adoption resistance': ['resistant', 'reluctant', 'pushback', 'skeptical'],
      'resource constraints': ['limited', 'budget', 'staff', 'time', 'resources'],
      'technical debt': ['legacy', 'outdated', 'technical debt', 'old system'],
      'security risks': ['security', 'breach', 'vulnerable', 'risk', 'threat'],
      'compliance issues': ['compliance', 'regulation', 'audit', 'legal'],
      'skill gaps': ['training', 'skills', 'knowledge', 'expertise', 'learning curve'],
      'integration challenges': ['integrate', 'compatible', 'connect', 'interface']
    };
    
    const lowerResponse = response.toLowerCase();
    
    for (const [concern, indicators] of Object.entries(concernIndicators)) {
      if (indicators.some(indicator => lowerResponse.includes(indicator))) {
        concerns.push(concern);
      }
    }
    
    return concerns;
  }

  /**
   * Extract stakeholders mentioned
   */
  private extractStakeholders(response: string): string[] {
    const stakeholders: string[] = [];
    
    const stakeholderPatterns = [
      /\b(CEO|CTO|CFO|COO|executive|leadership|board)\b/gi,
      /\b(manager|supervisor|team lead|department head)\b/gi,
      /\b(employee|staff|team member|worker)\b/gi,
      /\b(customer|client|user|patient|beneficiary)\b/gi,
      /\b(vendor|supplier|partner|contractor)\b/gi,
      /\b(donor|investor|funder|sponsor)\b/gi,
      /\b(regulator|auditor|inspector|compliance officer)\b/gi
    ];
    
    for (const pattern of stakeholderPatterns) {
      const matches = response.match(pattern);
      if (matches) {
        stakeholders.push(...matches.map(m => m.toLowerCase()));
      }
    }
    
    return [...new Set(stakeholders)];
  }

  /**
   * Analyze emotional tone
   */
  private analyzeEmotionalTone(response: string): ResponseAnalysis['emotionalTone'] {
    const positive = /excited|enthusiastic|optimistic|confident|eager|great|excellent/i;
    const concerned = /concerned|worried|unsure|hesitant|challenging|difficult/i;
    const frustrated = /frustrated|annoyed|stuck|impossible|never|can't/i;
    
    if (frustrated.test(response)) return 'frustrated';
    if (concerned.test(response)) return 'concerned';
    if (positive.test(response)) return 'positive';
    return 'neutral';
  }

  /**
   * Assess response clarity
   */
  private assessClarity(response: string, question: string): ResponseAnalysis['clarityLevel'] {
    // Check if response directly addresses the question
    const questionKeywords = question.toLowerCase().split(' ')
      .filter(word => word.length > 4);
    
    const responseWords = response.toLowerCase().split(' ');
    const relevance = questionKeywords.filter(keyword => 
      responseWords.includes(keyword)
    ).length / questionKeywords.length;
    
    // Check for contradictions
    const hasContradiction = /but|however|although|except|not sure/i.test(response);
    
    // Check for specificity
    const hasSpecifics = /specifically|exactly|precisely|\d+|%|\$/i.test(response);
    
    if (relevance < 0.2) return 'unclear';
    if (hasContradiction && !hasSpecifics) return 'somewhat_clear';
    if (hasContradiction && hasSpecifics) return 'clear';
    if (relevance > 0.5 && hasSpecifics) return 'clear';
    
    return 'somewhat_clear';
  }

  /**
   * Calculate response confidence
   */
  private calculateResponseConfidence(
    quality: ResponseAnalysis['quality'],
    clarity: ResponseAnalysis['clarityLevel'],
    length: number
  ): number {
    let confidence = 0.5;
    
    // Quality contribution
    switch (quality) {
      case 'comprehensive': confidence += 0.3; break;
      case 'detailed': confidence += 0.2; break;
      case 'moderate': confidence += 0.1; break;
    }
    
    // Clarity contribution
    switch (clarity) {
      case 'clear': confidence += 0.2; break;
      case 'somewhat_clear': confidence += 0.1; break;
      case 'contradictory': confidence -= 0.1; break;
    }
    
    // Length contribution (diminishing returns)
    if (length > 100) confidence += 0.05;
    if (length > 300) confidence += 0.05;
    
    return Math.min(0.95, Math.max(0.1, confidence));
  }

  /**
   * Analyze recurring themes across responses
   */
  private async analyzeRecurringThemes(
    context: SessionContext
  ): Promise<PatternRecognition['recurringThemes']> {
    const themeCount: Record<string, { count: number; sentiment: number }> = {};
    
    // Count theme occurrences and sentiment
    for (const response of context.responses) {
      const responseText = JSON.stringify(response.answer);
      const themes = await this.detectThemes(responseText, response.question);
      const tone = this.analyzeEmotionalTone(responseText);
      
      const sentimentScore = tone === 'positive' ? 1 : 
                            tone === 'negative' ? -1 : 0;
      
      for (const theme of themes) {
        if (!themeCount[theme]) {
          themeCount[theme] = { count: 0, sentiment: 0 };
        }
        themeCount[theme].count++;
        themeCount[theme].sentiment += sentimentScore;
      }
    }
    
    // Convert to array and sort by frequency
    return Object.entries(themeCount)
      .map(([theme, data]) => ({
        theme,
        frequency: data.count,
        sentiment: data.sentiment > 0 ? 'positive' as const :
                   data.sentiment < 0 ? 'negative' as const : 'neutral' as const
      }))
      .sort((a, b) => b.frequency - a.frequency);
  }

  /**
   * Identify concern patterns
   */
  private identifyConcernPatterns(
    context: SessionContext
  ): PatternRecognition['concernPatterns'] {
    const concerns: Record<string, string[]> = {};
    
    for (const response of context.responses) {
      const responseText = JSON.stringify(response.answer);
      const identifiedConcerns = this.identifyConcerns(responseText);
      
      for (const concern of identifiedConcerns) {
        if (!concerns[concern]) {
          concerns[concern] = [];
        }
        concerns[concern].push(response.question);
      }
    }
    
    // Assess severity based on frequency and context
    return Object.entries(concerns).map(([concern, relatedResponses]) => ({
      concern,
      severity: relatedResponses.length > 3 ? 'high' :
               relatedResponses.length > 1 ? 'medium' : 'low',
      relatedResponses
    }));
  }

  /**
   * Map stakeholder dynamics
   */
  private mapStakeholderDynamics(
    context: SessionContext
  ): PatternRecognition['stakeholderDynamics'] {
    const dynamics = {
      champions: [] as string[],
      skeptics: [] as string[],
      neutralParties: [] as string[],
      decisionMakers: [] as string[]
    };
    
    for (const response of context.responses) {
      const responseText = JSON.stringify(response.answer);
      const stakeholders = this.extractStakeholders(responseText);
      
      // Categorize based on context
      if (/champion|advocate|supporter|enthusiastic/i.test(responseText)) {
        dynamics.champions.push(...stakeholders);
      }
      if (/skeptic|resistant|concerned|opposed/i.test(responseText)) {
        dynamics.skeptics.push(...stakeholders);
      }
      if (/decision|approve|authorize|sign-off/i.test(responseText)) {
        dynamics.decisionMakers.push(...stakeholders);
      }
    }
    
    // Remove duplicates
    dynamics.champions = [...new Set(dynamics.champions)];
    dynamics.skeptics = [...new Set(dynamics.skeptics)];
    dynamics.decisionMakers = [...new Set(dynamics.decisionMakers)];
    
    // Remaining stakeholders are neutral
    const allStakeholders = new Set([
      ...dynamics.champions,
      ...dynamics.skeptics,
      ...dynamics.decisionMakers
    ]);
    
    return dynamics;
  }

  /**
   * Assess organizational readiness
   */
  private async assessOrganizationalReadiness(
    context: SessionContext,
    themes: PatternRecognition['recurringThemes'],
    concerns: PatternRecognition['concernPatterns']
  ): Promise<PatternRecognition['organizationalReadiness']> {
    const strengths: string[] = [];
    const gaps: string[] = [];
    const recommendations: string[] = [];
    let score = 50; // Base score
    
    // Positive indicators
    if (themes.some(t => t.theme === 'innovation' && t.sentiment === 'positive')) {
      strengths.push('Innovation mindset');
      score += 10;
    }
    if (themes.some(t => t.theme === 'collaboration' && t.frequency > 2)) {
      strengths.push('Strong collaboration culture');
      score += 10;
    }
    
    // Negative indicators
    if (concerns.some(c => c.concern === 'adoption resistance' && c.severity === 'high')) {
      gaps.push('Change management capabilities');
      score -= 15;
      recommendations.push('Develop comprehensive change management strategy');
    }
    if (concerns.some(c => c.concern === 'resource constraints' && c.severity === 'high')) {
      gaps.push('Resource availability');
      score -= 10;
      recommendations.push('Consider phased implementation approach');
    }
    
    // Tech readiness
    const techComfort = context.userProfile.techComfortLevel || 5;
    if (techComfort < 4) {
      gaps.push('Technical expertise');
      recommendations.push('Invest in training and skill development');
      score -= 10;
    } else if (techComfort > 7) {
      strengths.push('Strong technical foundation');
      score += 10;
    }
    
    return {
      score: Math.max(0, Math.min(100, score)),
      strengths,
      gaps,
      recommendations
    };
  }

  /**
   * Determine learning style
   */
  private determineLearningStyle(
    context: SessionContext
  ): LearningInsights['userLearningStyle'] {
    let visual = 0, analytical = 0, practical = 0, conceptual = 0;
    
    for (const response of context.responses) {
      const text = JSON.stringify(response.answer).toLowerCase();
      
      if (/diagram|chart|visual|picture|show me/i.test(text)) visual++;
      if (/data|metric|measure|analyze|number/i.test(text)) analytical++;
      if (/example|case study|how to|implement|practical/i.test(text)) practical++;
      if (/theory|concept|principle|why|philosophy/i.test(text)) conceptual++;
    }
    
    const max = Math.max(visual, analytical, practical, conceptual);
    
    if (analytical === max) return 'analytical';
    if (practical === max) return 'practical';
    if (conceptual === max) return 'conceptual';
    return 'visual';
  }

  /**
   * Assess detail preference
   */
  private assessDetailPreference(
    context: SessionContext
  ): LearningInsights['preferredDetailLevel'] {
    const avgResponseLength = context.responses.reduce((sum, r) => 
      sum + JSON.stringify(r.answer).length, 0
    ) / context.responses.length;
    
    if (avgResponseLength < 100) return 'high-level';
    if (avgResponseLength > 300) return 'detailed';
    return 'balanced';
  }

  /**
   * Identify decision-making style
   */
  private identifyDecisionStyle(
    context: SessionContext,
    userProfile: UserProfile
  ): LearningInsights['decisionMakingStyle'] {
    let dataScore = 0, consensusScore = 0, intuitiveScore = 0;
    
    for (const response of context.responses) {
      const text = JSON.stringify(response.answer).toLowerCase();
      
      if (/data|metric|evidence|proof|study/i.test(text)) dataScore++;
      if (/team|consensus|agree|discuss|collaborate/i.test(text)) consensusScore++;
      if (/feel|believe|think|sense|intuition/i.test(text)) intuitiveScore++;
    }
    
    // Consider role
    if (userProfile.role?.includes('lead')) {
      return 'hierarchical';
    }
    
    const max = Math.max(dataScore, consensusScore, intuitiveScore);
    
    if (dataScore === max) return 'data-driven';
    if (consensusScore === max) return 'consensus-based';
    return 'intuitive';
  }

  /**
   * Evaluate risk approach
   */
  private evaluateRiskApproach(
    context: SessionContext,
    userProfile: UserProfile
  ): LearningInsights['riskApproach'] {
    const riskTolerance = userProfile.riskTolerance || 5;
    
    if (riskTolerance <= 3) return 'risk-averse';
    if (riskTolerance >= 7) return 'risk-tolerant';
    return 'balanced';
  }

  /**
   * Determine change readiness
   */
  private determineChangeReadiness(
    context: SessionContext
  ): LearningInsights['changeReadiness'] {
    let readinessScore = 0;
    
    for (const response of context.responses) {
      const text = JSON.stringify(response.answer).toLowerCase();
      
      if (/ready|eager|excited|can't wait|asap/i.test(text)) readinessScore += 2;
      if (/cautious|careful|slow|gradual|pilot/i.test(text)) readinessScore += 0;
      if (/resistant|opposed|against|never|won't/i.test(text)) readinessScore -= 2;
    }
    
    if (readinessScore > 3) return 'ready';
    if (readinessScore < -2) return 'resistant';
    return 'cautious';
  }

  /**
   * Build understanding from responses
   */
  private buildUnderstanding(
    responses: any[]
  ): Record<string, any> {
    const understanding: Record<string, any> = {
      goals: [],
      challenges: [],
      priorities: [],
      constraints: [],
      stakeholders: []
    };
    
    for (const response of responses) {
      const text = JSON.stringify(response.response).toLowerCase();
      
      if (response.question.text.toLowerCase().includes('goal')) {
        understanding.goals.push(response.response);
      }
      if (response.question.text.toLowerCase().includes('challenge')) {
        understanding.challenges.push(response.response);
      }
      if (response.question.text.toLowerCase().includes('priority')) {
        understanding.priorities.push(response.response);
      }
    }
    
    return understanding;
  }

  /**
   * Identify knowledge gaps
   */
  private identifyKnowledgeGaps(responses: any[]): string[] {
    const gaps: string[] = [];
    const coveredTopics = new Set<string>();
    
    for (const response of responses) {
      const questionText = response.question.text.toLowerCase();
      
      if (questionText.includes('budget')) coveredTopics.add('budget');
      if (questionText.includes('timeline')) coveredTopics.add('timeline');
      if (questionText.includes('team')) coveredTopics.add('team');
      if (questionText.includes('security')) coveredTopics.add('security');
      if (questionText.includes('integration')) coveredTopics.add('integration');
    }
    
    // Check for missing critical topics
    const criticalTopics = ['budget', 'timeline', 'team', 'security', 'success metrics'];
    
    for (const topic of criticalTopics) {
      if (!coveredTopics.has(topic)) {
        gaps.push(`${topic} requirements not fully explored`);
      }
    }
    
    return gaps;
  }

  /**
   * Track assumption validation
   */
  private trackAssumptions(
    initial: Record<string, any>,
    current: Record<string, any>
  ): { validated: string[]; invalidated: string[] } {
    const validated: string[] = [];
    const invalidated: string[] = [];
    
    // This is simplified - in production, use more sophisticated comparison
    if (initial.goals?.length > 0 && current.goals?.length > initial.goals.length) {
      validated.push('Initial goals remain relevant');
    }
    
    if (initial.challenges?.length !== current.challenges?.length) {
      invalidated.push('Initial challenge assessment was incomplete');
    }
    
    return { validated, invalidated };
  }

  /**
   * Extract emergent insights
   */
  private async extractEmergentInsights(
    responses: any[],
    understanding: Record<string, any>
  ): Promise<string[]> {
    const insights: string[] = [];
    
    // Look for unexpected connections
    if (understanding.goals?.some((g: string) => g.includes('efficiency')) &&
        understanding.challenges?.some((c: string) => c.includes('culture'))) {
      insights.push('Cultural factors may impact efficiency initiatives');
    }
    
    // Look for pattern shifts over time
    const earlyResponses = responses.slice(0, 3);
    const laterResponses = responses.slice(-3);
    
    const earlyTone = earlyResponses.map(r => 
      this.analyzeEmotionalTone(JSON.stringify(r.response))
    );
    const laterTone = laterResponses.map(r => 
      this.analyzeEmotionalTone(JSON.stringify(r.response))
    );
    
    if (earlyTone.includes('concerned') && laterTone.includes('positive')) {
      insights.push('Confidence has increased through the discovery process');
    }
    
    return insights;
  }
}

// Export singleton instance
export const progressiveLearningService = new ProgressiveLearningService();