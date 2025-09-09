/**
 * AI Orchestrator Service
 * Master orchestration layer that coordinates all AI services
 * for the adaptive questionnaire system
 */

import { claudeService } from './claude.service';
import { adaptivePromptService } from './adaptive-prompt.service';
import { dynamicQuestionService } from './dynamic-question.service';
import { progressiveLearningService } from './progressive-learning.service';
import { playbookAssemblyService } from './playbook-assembly.service';
import { questionRoutingService } from './question-routing.service';
import { sessionContextService } from '../context/session-context.service';
import { promptTemplateService } from '../templates/prompt-template.service';
import { prisma } from '../../prisma';
import type { QuestionnaireSession, UserProfile, Question } from '@prisma/client';

export interface QuestionnaireFlowState {
  sessionId: string;
  currentPhase: 'onboarding' | 'discovery' | 'deep-dive' | 'validation' | 'completion';
  questionsAsked: number;
  questionsRemaining: number;
  completionPercentage: number;
  currentTrack: string;
  engagementLevel: string;
  confidence: number;
}

export interface AdaptiveQuestionResult {
  question: Question;
  educationalContent: {
    whyItMatters: string;
    stakeholderImpact: string;
    bestPractice: string;
    commonPitfalls: string;
    industrySpecific: string;
  };
  suggestedFollowUps: string[];
  metadata: {
    track: string;
    depth: string;
    isGenerated: boolean;
    confidence: number;
  };
}

export interface ResponseProcessingResult {
  analysis: {
    quality: string;
    themes: string[];
    concerns: string[];
    stakeholders: string[];
    confidence: number;
  };
  feedback: {
    acknowledgment: string;
    encouragement: string;
    education: string;
    nextDirection: string;
  };
  flowAdjustment?: {
    reason: string;
    newTrack?: string;
    depthChange?: string;
  };
}

export interface PlaybookGenerationResult {
  playbook: any; // PlaybookStructure from playbook-assembly.service
  summary: string;
  completeness: number;
  recommendations: string[];
}

export class AIOrchestrator {
  /**
   * Initialize a new questionnaire session with AI context
   */
  async initializeSession(userId: string, userProfile: UserProfile): Promise<QuestionnaireSession> {
    // Create session with AI context
    const session = await prisma.questionnaireSession.create({
      data: {
        userProfileId: userProfile.id,
        status: 'IN_PROGRESS',
        currentQuestionIndex: 0,
        totalQuestions: 20, // Adaptive, may change
        completionRate: 0,
        aiContext: {
          phase: 'onboarding',
          themes: [],
          entities: {},
          stakeholders: {},
          confidence: 0.5,
          adaptations: {
            trackPreferences: {},
            responsePatterns: {},
            learningInsights: {}
          }
        },
        sessionMetadata: {
          startTime: new Date(),
          userAgent: 'web',
          version: '1.0.0'
        }
      }
    });
    
    // Initialize context service
    await sessionContextService.getSessionContext(session.id);
    
    console.log(`✅ Initialized AI questionnaire session: ${session.id}`);
    
    return session;
  }

  /**
   * Get the next adaptive question
   */
  async getNextAdaptiveQuestion(sessionId: string): Promise<AdaptiveQuestionResult | null> {
    try {
      // Get session and profile
      const session = await prisma.questionnaireSession.findUnique({
        where: { id: sessionId },
        include: { userProfile: true }
      });
      
      if (!session) {
        throw new Error(`Session not found: ${sessionId}`);
      }
      
      // Check if session is complete
      if (session.status === 'COMPLETED') {
        return null;
      }
      
      // Get flow state
      const flowState = await this.getFlowState(sessionId);
      
      // Use dynamic question service to generate next question
      const generatedQuestion = await dynamicQuestionService.generateNextQuestion(
        session,
        session.userProfile
      );
      
      // Log AI interaction
      await this.logAIInteraction(session.id, {
        type: 'question_generation',
        input: { flowState },
        output: generatedQuestion,
        model: 'claude-3-5-sonnet'
      });
      
      // Update session progress
      await this.updateSessionProgress(session.id, flowState);
      
      return {
        question: generatedQuestion.question,
        educationalContent: generatedQuestion.educationalContent,
        suggestedFollowUps: generatedQuestion.suggestedFollowUps,
        metadata: {
          track: generatedQuestion.track,
          depth: 'intermediate', // From generation context
          isGenerated: true,
          confidence: generatedQuestion.reasoning.includes('high confidence') ? 0.9 : 0.7
        }
      };
    } catch (error) {
      console.error('Error getting next adaptive question:', error);
      
      // Fallback to routing service
      const routingResult = await questionRoutingService.getNextQuestion(sessionId);
      
      if (routingResult.question) {
        return {
          question: routingResult.question,
          educationalContent: {
            whyItMatters: 'This question helps us understand your specific needs.',
            stakeholderImpact: 'Your response will shape recommendations for all stakeholders.',
            bestPractice: 'Provide specific details to get tailored guidance.',
            commonPitfalls: 'Avoid being too general or vague.',
            industrySpecific: 'Consider your industry context when responding.'
          },
          suggestedFollowUps: [],
          metadata: {
            track: 'general',
            depth: 'surface',
            isGenerated: routingResult.isGenerated,
            confidence: 0.5
          }
        };
      }
      
      return null;
    }
  }

  /**
   * Process a user response with full AI analysis
   */
  async processResponse(
    sessionId: string,
    questionId: string,
    response: any
  ): Promise<ResponseProcessingResult> {
    try {
      // Submit response through routing service
      await questionRoutingService.submitResponse(sessionId, questionId, response);
      
      // Get session context
      const session = await prisma.questionnaireSession.findUnique({
        where: { id: sessionId },
        include: { userProfile: true }
      });
      
      if (!session) {
        throw new Error('Session not found');
      }
      
      // Get the question
      const question = await prisma.question.findUnique({
        where: { id: questionId }
      });
      
      if (!question) {
        throw new Error('Question not found');
      }
      
      // Analyze response with progressive learning
      const analysis = await progressiveLearningService.analyzeResponse(
        response,
        question.text,
        sessionId
      );
      
      // Generate adaptive feedback
      const feedback = await progressiveLearningService.generateAdaptiveFeedback(
        sessionId,
        response
      );
      
      // Check if flow adjustment is needed
      const patterns = await progressiveLearningService.recognizePatterns(sessionId);
      const responsePatterns = await dynamicQuestionService.analyzeResponsePatterns(sessionId);
      
      let flowAdjustment;
      if (responsePatterns.suggestedPivot) {
        flowAdjustment = {
          reason: `Pivoting to explore ${responsePatterns.suggestedPivot} based on response patterns`,
          newTrack: responsePatterns.suggestedPivot,
          depthChange: responsePatterns.responseQuality === 'brief' ? 'surface' : 'deep'
        };
      }
      
      // Log interaction
      await this.logAIInteraction(sessionId, {
        type: 'response_analysis',
        input: { question: question.text, response },
        output: { analysis, feedback, flowAdjustment },
        model: 'claude-3-5-sonnet'
      });
      
      return {
        analysis: {
          quality: analysis.quality,
          themes: analysis.detectedThemes,
          concerns: analysis.identifiedConcerns,
          stakeholders: analysis.stakeholders,
          confidence: analysis.confidence
        },
        feedback: {
          acknowledgment: feedback.feedback,
          encouragement: feedback.encouragement,
          education: feedback.clarificationNeeded || 'Great insight!',
          nextDirection: feedback.suggestedDirection
        },
        flowAdjustment
      };
    } catch (error) {
      console.error('Error processing response:', error);
      
      // Return minimal feedback
      return {
        analysis: {
          quality: 'moderate',
          themes: [],
          concerns: [],
          stakeholders: [],
          confidence: 0.5
        },
        feedback: {
          acknowledgment: 'Thank you for your response.',
          encouragement: 'Your input is valuable.',
          education: 'This helps us understand your needs better.',
          nextDirection: 'Let\'s continue exploring your requirements.'
        }
      };
    }
  }

  /**
   * Generate the final playbook
   */
  async generatePlaybook(sessionId: string): Promise<PlaybookGenerationResult> {
    try {
      // Get session and profile
      const session = await prisma.questionnaireSession.findUnique({
        where: { id: sessionId },
        include: { userProfile: true }
      });
      
      if (!session) {
        throw new Error('Session not found');
      }
      
      // Analyze final patterns
      const patterns = await progressiveLearningService.recognizePatterns(sessionId);
      const contextEvolution = await progressiveLearningService.trackContextEvolution(sessionId);
      const learningInsights = await progressiveLearningService.extractLearningInsights(
        sessionId,
        session.userProfile
      );
      
      // Generate playbook
      const playbook = await playbookAssemblyService.assemblePlaybook(
        sessionId,
        session.userProfile
      );
      
      // Calculate completeness
      const completeness = this.calculatePlaybookCompleteness(playbook, contextEvolution);
      
      // Generate recommendations
      const recommendations = this.generateFinalRecommendations(
        patterns,
        learningInsights,
        completeness
      );
      
      // Create summary
      const summary = await this.generatePlaybookSummary(playbook, session.userProfile);
      
      // Mark session as complete
      await prisma.questionnaireSession.update({
        where: { id: sessionId },
        data: {
          status: 'COMPLETED',
          completionRate: 100,
          completedAt: new Date()
        }
      });
      
      // Log final interaction
      await this.logAIInteraction(sessionId, {
        type: 'playbook_generation',
        input: { patterns, insights: learningInsights },
        output: { playbook: playbook.title, completeness, recommendations },
        model: 'claude-3-5-sonnet'
      });
      
      return {
        playbook,
        summary,
        completeness,
        recommendations
      };
    } catch (error) {
      console.error('Error generating playbook:', error);
      throw error;
    }
  }

  /**
   * Get current flow state
   */
  private async getFlowState(sessionId: string): Promise<QuestionnaireFlowState> {
    const session = await prisma.questionnaireSession.findUnique({
      where: { id: sessionId },
      include: {
        responses: true
      }
    });
    
    if (!session) {
      throw new Error('Session not found');
    }
    
    const context = await sessionContextService.getSessionContext(sessionId);
    const patterns = await dynamicQuestionService.analyzeResponsePatterns(sessionId);
    
    // Determine phase based on progress
    let currentPhase: QuestionnaireFlowState['currentPhase'];
    const responseCount = session.responses.length;
    
    if (responseCount < 3) currentPhase = 'onboarding';
    else if (responseCount < 8) currentPhase = 'discovery';
    else if (responseCount < 15) currentPhase = 'deep-dive';
    else if (responseCount < 18) currentPhase = 'validation';
    else currentPhase = 'completion';
    
    return {
      sessionId,
      currentPhase,
      questionsAsked: responseCount,
      questionsRemaining: Math.max(0, (session.totalQuestions || 20) - responseCount),
      completionPercentage: session.completionRate,
      currentTrack: patterns.dominantTrack,
      engagementLevel: patterns.engagementLevel,
      confidence: context.metadata.confidence || 0.5
    };
  }

  /**
   * Update session progress
   */
  private async updateSessionProgress(
    sessionId: string,
    flowState: QuestionnaireFlowState
  ): Promise<void> {
    await prisma.questionnaireSession.update({
      where: { id: sessionId },
      data: {
        currentQuestionIndex: flowState.questionsAsked,
        completionRate: flowState.completionPercentage,
        aiContext: {
          phase: flowState.currentPhase,
          currentTrack: flowState.currentTrack,
          engagementLevel: flowState.engagementLevel,
          confidence: flowState.confidence
        }
      }
    });
  }

  /**
   * Log AI interaction for analytics
   */
  private async logAIInteraction(
    sessionId: string,
    interaction: {
      type: string;
      input: any;
      output: any;
      model: string;
    }
  ): Promise<void> {
    try {
      await prisma.aIInteraction.create({
        data: {
          sessionId,
          prompt: JSON.stringify(interaction.input),
          response: JSON.stringify(interaction.output),
          model: interaction.model,
          metadata: {
            type: interaction.type,
            timestamp: new Date()
          }
        }
      });
    } catch (error) {
      console.error('Failed to log AI interaction:', error);
    }
  }

  /**
   * Calculate playbook completeness
   */
  private calculatePlaybookCompleteness(
    playbook: any,
    contextEvolution: any
  ): number {
    let score = 50; // Base score
    
    // Check section coverage
    const sectionCount = playbook.sections?.length || 0;
    if (sectionCount >= 8) score += 20;
    else if (sectionCount >= 6) score += 15;
    else if (sectionCount >= 4) score += 10;
    
    // Check knowledge gaps
    const gapCount = contextEvolution.knowledgeGaps?.length || 0;
    if (gapCount === 0) score += 15;
    else if (gapCount <= 2) score += 10;
    else if (gapCount <= 4) score += 5;
    
    // Check implementation details
    if (playbook.implementation?.timeline) score += 5;
    if (playbook.implementation?.budget) score += 5;
    if (playbook.implementation?.quickWins?.length > 0) score += 5;
    
    return Math.min(100, score);
  }

  /**
   * Generate final recommendations
   */
  private generateFinalRecommendations(
    patterns: any,
    insights: any,
    completeness: number
  ): string[] {
    const recommendations: string[] = [];
    
    // Completeness-based recommendations
    if (completeness < 70) {
      recommendations.push('Consider scheduling a follow-up session to explore gaps');
    }
    
    // Pattern-based recommendations
    if (patterns.organizationalReadiness?.score < 50) {
      recommendations.push('Focus on change management and capability building first');
    }
    
    if (patterns.concernPatterns?.some((c: any) => c.severity === 'high')) {
      recommendations.push('Address high-severity concerns before full implementation');
    }
    
    // Insight-based recommendations
    if (insights.changeReadiness === 'resistant') {
      recommendations.push('Implement pilot programs to build confidence');
    }
    
    if (insights.riskApproach === 'risk-averse') {
      recommendations.push('Start with low-risk, high-value initiatives');
    }
    
    // Always include these
    recommendations.push(
      'Review playbook with key stakeholders for alignment',
      'Establish success metrics before implementation',
      'Plan for iterative improvements based on feedback'
    );
    
    return recommendations.slice(0, 5);
  }

  /**
   * Generate playbook summary
   */
  private async generatePlaybookSummary(
    playbook: any,
    userProfile: UserProfile
  ): Promise<string> {
    const systemPrompt = `Create a concise executive summary of the AI implementation playbook.
    
Focus on:
1. Key objectives and outcomes
2. Implementation approach and timeline
3. Critical success factors
4. Main recommendations

Keep it to 2-3 paragraphs, suitable for executive presentation.`;

    const userMessage = `Playbook for ${userProfile.industry || 'organization'} with ${playbook.sections?.length || 0} sections.
Primary goals: ${userProfile.primaryGoals?.join(', ') || 'Not specified'}
Timeline: ${playbook.implementation?.timeline || 'To be determined'}`;

    const response = await claudeService.sendMessage(
      [{ role: 'user', content: userMessage }],
      systemPrompt
    );
    
    return response.content;
  }

  /**
   * Get session analytics and insights
   */
  async getSessionAnalytics(sessionId: string): Promise<{
    performance: any;
    patterns: any;
    insights: any;
    recommendations: string[];
  }> {
    const performance = await questionRoutingService.getSessionAnalytics(sessionId);
    const patterns = await progressiveLearningService.recognizePatterns(sessionId);
    
    const session = await prisma.questionnaireSession.findUnique({
      where: { id: sessionId },
      include: { userProfile: true }
    });
    
    if (!session) {
      throw new Error('Session not found');
    }
    
    const insights = await progressiveLearningService.extractLearningInsights(
      sessionId,
      session.userProfile
    );
    
    const recommendations = this.generateFinalRecommendations(
      patterns,
      insights,
      performance.completionRate
    );
    
    return {
      performance,
      patterns,
      insights,
      recommendations
    };
  }

  /**
   * Export session data for analysis
   */
  async exportSessionData(sessionId: string): Promise<{
    session: any;
    context: any;
    analytics: any;
    playbook?: any;
  }> {
    const session = await prisma.questionnaireSession.findUnique({
      where: { id: sessionId },
      include: {
        userProfile: true,
        responses: {
          include: { question: true }
        },
        aiInteractions: true
      }
    });
    
    if (!session) {
      throw new Error('Session not found');
    }
    
    const context = await sessionContextService.exportSessionData(sessionId);
    const analytics = await this.getSessionAnalytics(sessionId);
    
    let playbook;
    if (session.status === 'COMPLETED') {
      const playbookResult = await this.generatePlaybook(sessionId);
      playbook = playbookResult.playbook;
    }
    
    return {
      session: {
        id: session.id,
        status: session.status,
        startedAt: session.startedAt,
        completedAt: session.completedAt,
        completionRate: session.completionRate,
        totalQuestions: session.responses.length
      },
      context,
      analytics,
      playbook
    };
  }
}

// Export singleton instance
export const aiOrchestrator = new AIOrchestrator();