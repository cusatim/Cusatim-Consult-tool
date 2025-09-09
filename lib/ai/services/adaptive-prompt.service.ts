/**
 * Adaptive Prompt Engineering Service
 * Implements intelligent prompt adaptation based on user context,
 * response patterns, and first-principles thinking
 */

import { claudeService } from './claude.service';
import { promptTemplateService } from '../templates/prompt-template.service';
import { sessionContextService } from '../context/session-context.service';
import type { UserProfile, QuestionnaireSession } from '@prisma/client';
import type { SessionContext } from '../context/session-context.service';

export interface UserContext {
  industry: 'non-profit' | 'healthcare' | 'tech' | 'manufacturing' | 'other';
  orgSize: 'startup' | 'smb' | 'enterprise';
  role: 'leader' | 'supporter' | 'documenter' | 'explorer';
  techComfort: number; // 1-10 scale
  riskTolerance: 'low' | 'medium' | 'high';
  initiative: string;
}

export interface PromptAdaptation {
  basePrompt: string;
  contextualizations: string[];
  toneAdjustments: string[];
  educationalEnhancements: string[];
  stakeholderPerspectives: string[];
  firstPrincipleQuestions: string[];
}

export interface AdaptivePromptResult {
  prompt: string;
  adaptations: PromptAdaptation;
  reasoning: string;
  confidence: number;
}

export class AdaptivePromptService {
  /**
   * Generate an adaptive prompt based on user context and session state
   */
  async generateAdaptivePrompt(
    templateName: string,
    userProfile: UserProfile,
    session: QuestionnaireSession,
    additionalContext?: Record<string, any>
  ): Promise<AdaptivePromptResult> {
    // Get session context
    const sessionContext = await sessionContextService.getSessionContext(session.id);
    
    // Build user context
    const userContext = this.buildUserContext(userProfile);
    
    // Get base prompt template
    const basePrompt = await this.getBasePrompt(templateName, userProfile, session);
    
    // Apply contextual adaptations
    const adaptations = await this.applyAdaptations(
      basePrompt,
      userContext,
      sessionContext,
      additionalContext
    );
    
    // Construct final prompt
    const finalPrompt = this.constructFinalPrompt(adaptations);
    
    // Calculate confidence score
    const confidence = this.calculateConfidence(sessionContext, adaptations);
    
    return {
      prompt: finalPrompt,
      adaptations,
      reasoning: this.generateReasoning(userContext, adaptations),
      confidence
    };
  }

  /**
   * Build user context from profile
   */
  private buildUserContext(profile: UserProfile): UserContext {
    const industry = this.mapIndustry(profile.industry);
    const orgSize = this.mapOrgSize(profile.organizationSize);
    const role = this.mapRole(profile.role);
    const techComfort = profile.techComfortLevel || 5;
    const riskTolerance = this.mapRiskTolerance(profile.riskTolerance);
    
    // Extract initiative from goals
    const initiative = profile.primaryGoals?.join(', ') || 'organizational improvement';
    
    return {
      industry,
      orgSize,
      role,
      techComfort,
      riskTolerance,
      initiative
    };
  }

  /**
   * Get base prompt from template
   */
  private async getBasePrompt(
    templateName: string,
    userProfile: UserProfile,
    session: QuestionnaireSession
  ): Promise<string> {
    const compiled = await promptTemplateService.compileTemplate(
      templateName,
      {},
      userProfile,
      session
    );
    
    return compiled.prompt;
  }

  /**
   * Apply intelligent adaptations to the prompt
   */
  private async applyAdaptations(
    basePrompt: string,
    userContext: UserContext,
    sessionContext: SessionContext,
    additionalContext?: Record<string, any>
  ): Promise<PromptAdaptation> {
    const adaptation: PromptAdaptation = {
      basePrompt,
      contextualizations: [],
      toneAdjustments: [],
      educationalEnhancements: [],
      stakeholderPerspectives: [],
      firstPrincipleQuestions: []
    };

    // 1. Industry-specific contextualizations
    adaptation.contextualizations = this.getIndustryContextualizations(userContext);

    // 2. Tone adjustments based on tech comfort and role
    adaptation.toneAdjustments = this.getToneAdjustments(userContext);

    // 3. Educational enhancements based on learning needs
    adaptation.educationalEnhancements = this.getEducationalEnhancements(
      userContext,
      sessionContext
    );

    // 4. Stakeholder perspectives based on role
    adaptation.stakeholderPerspectives = this.getStakeholderPerspectives(userContext);

    // 5. First-principles questions for deeper understanding
    adaptation.firstPrincipleQuestions = this.getFirstPrincipleQuestions(
      userContext,
      sessionContext
    );

    return adaptation;
  }

  /**
   * Get industry-specific contextualizations
   */
  private getIndustryContextualizations(context: UserContext): string[] {
    const contextualizations: string[] = [];

    switch (context.industry) {
      case 'non-profit':
        contextualizations.push(
          'Consider donor expectations and mission alignment',
          'Account for limited technical resources and volunteer workforce',
          'Emphasize impact measurement and transparency requirements',
          'Address data privacy for beneficiary information'
        );
        break;
      
      case 'healthcare':
        contextualizations.push(
          'Ensure HIPAA compliance and patient privacy',
          'Consider clinical workflow integration',
          'Address regulatory requirements and audit trails',
          'Focus on patient outcomes and safety'
        );
        break;
      
      case 'tech':
        contextualizations.push(
          'Leverage existing technical infrastructure',
          'Consider developer experience and API integration',
          'Focus on scalability and performance metrics',
          'Address security and compliance standards'
        );
        break;
      
      case 'manufacturing':
        contextualizations.push(
          'Consider supply chain and operational efficiency',
          'Address safety and quality control requirements',
          'Focus on equipment integration and IoT capabilities',
          'Account for shift workers and floor operations'
        );
        break;
      
      default:
        contextualizations.push(
          'Consider industry best practices',
          'Address common organizational challenges',
          'Focus on sustainable implementation'
        );
    }

    // Add org size considerations
    switch (context.orgSize) {
      case 'startup':
        contextualizations.push('Prioritize rapid iteration and flexibility');
        break;
      case 'smb':
        contextualizations.push('Balance cost-effectiveness with capability');
        break;
      case 'enterprise':
        contextualizations.push('Ensure enterprise-grade security and scalability');
        break;
    }

    return contextualizations;
  }

  /**
   * Get tone adjustments based on user profile
   */
  private getToneAdjustments(context: UserContext): string[] {
    const adjustments: string[] = [];

    // Tech comfort adjustments
    if (context.techComfort < 4) {
      adjustments.push(
        'Use simple, non-technical language',
        'Provide clear explanations for technical concepts',
        'Include relatable analogies and examples',
        'Break down complex ideas into digestible steps'
      );
    } else if (context.techComfort > 7) {
      adjustments.push(
        'Use precise technical terminology',
        'Include implementation details and specifications',
        'Reference advanced concepts and patterns',
        'Provide technical depth and architectural considerations'
      );
    } else {
      adjustments.push(
        'Balance technical accuracy with accessibility',
        'Provide optional technical details',
        'Use progressive disclosure for complexity'
      );
    }

    // Role-based adjustments
    switch (context.role) {
      case 'leader':
        adjustments.push(
          'Focus on strategic value and ROI',
          'Emphasize organizational impact',
          'Include change management considerations'
        );
        break;
      
      case 'supporter':
        adjustments.push(
          'Emphasize team collaboration benefits',
          'Focus on process improvements',
          'Include training and adoption strategies'
        );
        break;
      
      case 'documenter':
        adjustments.push(
          'Provide detailed documentation guidance',
          'Include templates and frameworks',
          'Emphasize knowledge management'
        );
        break;
      
      case 'explorer':
        adjustments.push(
          'Encourage experimentation and learning',
          'Provide multiple options and alternatives',
          'Include innovative approaches'
        );
        break;
    }

    return adjustments;
  }

  /**
   * Get educational enhancements
   */
  private getEducationalEnhancements(
    context: UserContext,
    sessionContext: SessionContext
  ): string[] {
    const enhancements: string[] = [];

    // Identify knowledge gaps from responses
    const hasUncertainResponses = sessionContext.responses.some(
      r => r.confidence && r.confidence < 0.7
    );

    if (hasUncertainResponses) {
      enhancements.push(
        'Provide additional context for areas of uncertainty',
        'Include educational resources and references',
        'Explain the "why" behind recommendations'
      );
    }

    // Add learning style adaptations
    if (context.techComfort < 5) {
      enhancements.push(
        'Use visual explanations and diagrams when possible',
        'Provide step-by-step guidance',
        'Include success stories and case studies'
      );
    }

    // Add domain-specific education
    if (context.industry === 'non-profit' && sessionContext.themes.includes('efficiency')) {
      enhancements.push(
        'Explain how AI can amplify mission impact',
        'Provide examples from similar non-profit implementations',
        'Address common non-profit AI misconceptions'
      );
    }

    return enhancements;
  }

  /**
   * Get stakeholder perspectives
   */
  private getStakeholderPerspectives(context: UserContext): string[] {
    const perspectives: string[] = [];

    // Always include these core perspectives
    perspectives.push(
      'Consider impact on end users and beneficiaries',
      'Account for team member concerns and adoption',
      'Address leadership priorities and metrics'
    );

    // Add role-specific perspectives
    switch (context.role) {
      case 'leader':
        perspectives.push(
          'Board and investor considerations',
          'Competitive advantage and market positioning',
          'Long-term sustainability and growth'
        );
        break;
      
      case 'supporter':
        perspectives.push(
          'Team workload and morale impact',
          'Cross-functional collaboration needs',
          'Support and training requirements'
        );
        break;
    }

    // Add industry-specific stakeholders
    switch (context.industry) {
      case 'non-profit':
        perspectives.push(
          'Donor confidence and transparency',
          'Beneficiary privacy and dignity',
          'Volunteer engagement and retention'
        );
        break;
      
      case 'healthcare':
        perspectives.push(
          'Patient experience and outcomes',
          'Clinical staff workflow',
          'Regulatory compliance officers'
        );
        break;
    }

    return perspectives;
  }

  /**
   * Get first-principles questions
   */
  private getFirstPrincipleQuestions(
    context: UserContext,
    sessionContext: SessionContext
  ): string[] {
    const questions: string[] = [];

    // Core first-principles questions
    questions.push(
      'What problem are we fundamentally trying to solve?',
      'What would success look like if we had no constraints?',
      'What assumptions are we making that might not be true?'
    );

    // Context-specific first-principles
    if (sessionContext.themes.includes('efficiency')) {
      questions.push(
        'What is the root cause of current inefficiencies?',
        'If we redesigned this process from scratch, what would it look like?'
      );
    }

    if (sessionContext.themes.includes('scalability')) {
      questions.push(
        'What are the fundamental limits to growth?',
        'What would need to be true for 10x scale?'
      );
    }

    // Initiative-specific questions
    if (context.initiative.includes('AI')) {
      questions.push(
        'What unique value can AI provide that humans cannot?',
        'What human capabilities must we preserve and enhance?'
      );
    }

    return questions;
  }

  /**
   * Construct final prompt from adaptations
   */
  private constructFinalPrompt(adaptations: PromptAdaptation): string {
    const sections: string[] = [adaptations.basePrompt];

    // Add system context
    if (adaptations.contextualizations.length > 0) {
      sections.push('\n## Context to Consider:');
      adaptations.contextualizations.forEach(c => sections.push(`- ${c}`));
    }

    // Add tone guidance
    if (adaptations.toneAdjustments.length > 0) {
      sections.push('\n## Communication Style:');
      adaptations.toneAdjustments.forEach(t => sections.push(`- ${t}`));
    }

    // Add educational elements
    if (adaptations.educationalEnhancements.length > 0) {
      sections.push('\n## Educational Focus:');
      adaptations.educationalEnhancements.forEach(e => sections.push(`- ${e}`));
    }

    // Add stakeholder considerations
    if (adaptations.stakeholderPerspectives.length > 0) {
      sections.push('\n## Stakeholder Perspectives:');
      adaptations.stakeholderPerspectives.forEach(s => sections.push(`- ${s}`));
    }

    // Add first-principles thinking
    if (adaptations.firstPrincipleQuestions.length > 0) {
      sections.push('\n## First-Principles Questions to Explore:');
      adaptations.firstPrincipleQuestions.forEach(q => sections.push(`- ${q}`));
    }

    return sections.join('\n');
  }

  /**
   * Calculate confidence score
   */
  private calculateConfidence(
    sessionContext: SessionContext,
    adaptations: PromptAdaptation
  ): number {
    let confidence = 0.5; // Base confidence

    // Increase confidence based on response count
    const responseCount = sessionContext.responses.length;
    if (responseCount > 10) confidence += 0.2;
    else if (responseCount > 5) confidence += 0.1;

    // Increase confidence based on identified themes
    const themeCount = sessionContext.themes.length;
    if (themeCount > 5) confidence += 0.15;
    else if (themeCount > 2) confidence += 0.1;

    // Increase confidence based on adaptation specificity
    const totalAdaptations = 
      adaptations.contextualizations.length +
      adaptations.toneAdjustments.length +
      adaptations.educationalEnhancements.length;
    
    if (totalAdaptations > 10) confidence += 0.15;
    else if (totalAdaptations > 5) confidence += 0.1;

    return Math.min(0.95, confidence); // Cap at 95%
  }

  /**
   * Generate reasoning explanation
   */
  private generateReasoning(
    context: UserContext,
    adaptations: PromptAdaptation
  ): string {
    const reasons: string[] = [];

    reasons.push(`Adapting for ${context.industry} industry with ${context.orgSize} organization size.`);
    reasons.push(`User role identified as ${context.role} with tech comfort level ${context.techComfort}/10.`);
    reasons.push(`Risk tolerance is ${context.riskTolerance}, adjusting recommendations accordingly.`);
    
    if (adaptations.contextualizations.length > 0) {
      reasons.push(`Applied ${adaptations.contextualizations.length} industry-specific contextualizations.`);
    }
    
    if (adaptations.educationalEnhancements.length > 0) {
      reasons.push(`Added ${adaptations.educationalEnhancements.length} educational enhancements.`);
    }
    
    if (adaptations.firstPrincipleQuestions.length > 0) {
      reasons.push(`Included ${adaptations.firstPrincipleQuestions.length} first-principles questions.`);
    }

    return reasons.join(' ');
  }

  /**
   * Helper method to map industry string
   */
  private mapIndustry(industry?: string | null): UserContext['industry'] {
    if (!industry) return 'other';
    const normalized = industry.toLowerCase();
    
    if (normalized.includes('non-profit') || normalized.includes('nonprofit')) return 'non-profit';
    if (normalized.includes('health')) return 'healthcare';
    if (normalized.includes('tech') || normalized.includes('software')) return 'tech';
    if (normalized.includes('manufactur')) return 'manufacturing';
    
    return 'other';
  }

  /**
   * Helper method to map organization size
   */
  private mapOrgSize(size?: string | null): UserContext['orgSize'] {
    if (!size) return 'smb';
    const normalized = size.toLowerCase();
    
    if (normalized.includes('startup') || normalized.includes('small')) return 'startup';
    if (normalized.includes('enterprise') || normalized.includes('large')) return 'enterprise';
    
    return 'smb';
  }

  /**
   * Helper method to map role
   */
  private mapRole(role?: string | null): UserContext['role'] {
    if (!role) return 'explorer';
    const normalized = role.toLowerCase();
    
    if (normalized.includes('lead') || normalized.includes('executive') || 
        normalized.includes('director') || normalized.includes('manager')) return 'leader';
    if (normalized.includes('support') || normalized.includes('assist')) return 'supporter';
    if (normalized.includes('document') || normalized.includes('writer')) return 'documenter';
    
    return 'explorer';
  }

  /**
   * Helper method to map risk tolerance
   */
  private mapRiskTolerance(tolerance?: number | null): UserContext['riskTolerance'] {
    if (!tolerance) return 'medium';
    
    if (tolerance <= 3) return 'low';
    if (tolerance >= 7) return 'high';
    
    return 'medium';
  }
}

// Export singleton instance
export const adaptivePromptService = new AdaptivePromptService();