/**
 * Playbook Section Assembly Service
 * Intelligently maps questionnaire responses to comprehensive playbook sections
 * using the research-backed 8-section framework
 */

import { claudeService } from './claude.service';
import { adaptivePromptService } from './adaptive-prompt.service';
import { progressiveLearningService } from './progressive-learning.service';
import { sessionContextService } from '../context/session-context.service';
import type { QuestionnaireSession, UserProfile } from '@prisma/client';
import type { SessionContext } from '../context/session-context.service';
import type { PatternRecognition } from './progressive-learning.service';

export type PlaybookSection = 
  | 'strategicFoundation'
  | 'assessmentPlanning'
  | 'designPreparation'
  | 'pilotImplementation'
  | 'fullScaleImplementation'
  | 'monitoringOptimization'
  | 'governanceControl'
  | 'knowledgeManagement';

export interface SectionContent {
  sectionId: PlaybookSection;
  title: string;
  executiveSummary: string;
  keyObjectives: string[];
  detailedContent: {
    overview: string;
    steps: Array<{
      title: string;
      description: string;
      actions: string[];
      timeline: string;
      responsibilities: string[];
      successCriteria: string[];
    }>;
    deliverables: string[];
    risks: Array<{
      risk: string;
      likelihood: 'low' | 'medium' | 'high';
      impact: 'low' | 'medium' | 'high';
      mitigation: string;
    }>;
    dependencies: string[];
  };
  stakeholderGuidance: {
    champions: string[];
    skeptics: string[];
    decisionMakers: string[];
  };
  industrySpecific: string[];
  bestPractices: string[];
  commonPitfalls: string[];
  resources: Array<{
    type: 'template' | 'guide' | 'checklist' | 'tool';
    title: string;
    description: string;
    link?: string;
  }>;
  metrics: Array<{
    metric: string;
    baseline: string;
    target: string;
    measurementMethod: string;
  }>;
}

export interface PlaybookStructure {
  title: string;
  executiveSummary: string;
  sections: SectionContent[];
  implementation: {
    timeline: string;
    budget: string;
    teamStructure: string;
    quickWins: string[];
    longTermGoals: string[];
  };
  appendices: {
    glossary: Record<string, string>;
    references: string[];
    templates: string[];
  };
}

export class PlaybookAssemblyService {
  // Section definitions with mapping rules
  private readonly sectionDefinitions: Record<PlaybookSection, {
    title: string;
    description: string;
    triggerThemes: string[];
    requiredResponses: string[];
    importance: 'critical' | 'important' | 'supplementary';
  }> = {
    strategicFoundation: {
      title: 'Strategic Foundation & Vision',
      description: 'Establishes the vision, scope, and stakeholder alignment for AI implementation',
      triggerThemes: ['vision', 'goals', 'strategy', 'mission', 'objectives'],
      requiredResponses: ['goals', 'initiative', 'stakeholders'],
      importance: 'critical'
    },
    assessmentPlanning: {
      title: 'Current State Assessment & Planning',
      description: 'Evaluates current capabilities, identifies gaps, and plans the transformation',
      triggerThemes: ['assessment', 'current state', 'gaps', 'capabilities', 'resources'],
      requiredResponses: ['current tools', 'challenges', 'resources'],
      importance: 'critical'
    },
    designPreparation: {
      title: 'Solution Design & Preparation',
      description: 'Designs the AI solution architecture and prepares for implementation',
      triggerThemes: ['design', 'architecture', 'solution', 'requirements', 'specifications'],
      requiredResponses: ['requirements', 'constraints', 'preferences'],
      importance: 'important'
    },
    pilotImplementation: {
      title: 'Pilot Implementation & Testing',
      description: 'Implements pilot programs to validate approach and refine solutions',
      triggerThemes: ['pilot', 'test', 'validate', 'proof of concept', 'trial'],
      requiredResponses: ['pilot scope', 'success criteria', 'test users'],
      importance: 'important'
    },
    fullScaleImplementation: {
      title: 'Full-Scale Implementation & Rollout',
      description: 'Executes organization-wide deployment with training and support',
      triggerThemes: ['rollout', 'deployment', 'implementation', 'training', 'adoption'],
      requiredResponses: ['timeline', 'training needs', 'communication plan'],
      importance: 'critical'
    },
    monitoringOptimization: {
      title: 'Monitoring & Continuous Optimization',
      description: 'Establishes monitoring systems and continuous improvement processes',
      triggerThemes: ['monitoring', 'metrics', 'optimization', 'improvement', 'performance'],
      requiredResponses: ['kpis', 'monitoring frequency', 'optimization goals'],
      importance: 'important'
    },
    governanceControl: {
      title: 'Governance & Control Framework',
      description: 'Implements governance structures, compliance, and risk management',
      triggerThemes: ['governance', 'compliance', 'risk', 'control', 'audit', 'security'],
      requiredResponses: ['governance structure', 'compliance needs', 'risk tolerance'],
      importance: 'critical'
    },
    knowledgeManagement: {
      title: 'Knowledge Management & Capability Building',
      description: 'Develops documentation, knowledge transfer, and organizational learning',
      triggerThemes: ['knowledge', 'documentation', 'learning', 'capability', 'skills'],
      requiredResponses: ['documentation needs', 'skill gaps', 'knowledge transfer'],
      importance: 'supplementary'
    }
  };

  /**
   * Assemble a complete playbook from session responses
   */
  async assemblePlaybook(
    sessionId: string,
    userProfile: UserProfile
  ): Promise<PlaybookStructure> {
    // Get session context and patterns
    const context = await sessionContextService.getSessionContext(sessionId);
    const patterns = await progressiveLearningService.recognizePatterns(sessionId);
    
    // Determine which sections to include
    const sectionsToInclude = await this.determineSections(context, patterns);
    
    // Generate content for each section
    const sections = await Promise.all(
      sectionsToInclude.map(sectionId => 
        this.generateSectionContent(sectionId, context, patterns, userProfile)
      )
    );
    
    // Generate executive summary
    const executiveSummary = await this.generateExecutiveSummary(
      sections,
      context,
      userProfile
    );
    
    // Generate implementation guidance
    const implementation = await this.generateImplementationGuidance(
      sections,
      context,
      patterns
    );
    
    // Generate appendices
    const appendices = this.generateAppendices(sections, context);
    
    return {
      title: this.generatePlaybookTitle(userProfile, context),
      executiveSummary,
      sections,
      implementation,
      appendices
    };
  }

  /**
   * Determine which sections to include based on responses
   */
  private async determineSections(
    context: SessionContext,
    patterns: PatternRecognition
  ): Promise<PlaybookSection[]> {
    const sections: PlaybookSection[] = [];
    const responseThemes = new Set(context.themes);
    const concernThemes = new Set(patterns.concernPatterns.map(c => c.concern));
    
    // Always include critical sections
    for (const [sectionId, definition] of Object.entries(this.sectionDefinitions)) {
      if (definition.importance === 'critical') {
        sections.push(sectionId as PlaybookSection);
      }
    }
    
    // Add sections based on themes
    for (const [sectionId, definition] of Object.entries(this.sectionDefinitions)) {
      if (definition.importance !== 'critical') {
        // Check if any trigger themes match
        const hasMatchingTheme = definition.triggerThemes.some(theme => 
          responseThemes.has(theme) || 
          context.responses.some(r => 
            r.question.toLowerCase().includes(theme) ||
            JSON.stringify(r.answer).toLowerCase().includes(theme)
          )
        );
        
        if (hasMatchingTheme) {
          sections.push(sectionId as PlaybookSection);
        }
      }
    }
    
    // Special rules based on patterns
    if (concernThemes.has('adoption resistance')) {
      if (!sections.includes('pilotImplementation')) {
        sections.push('pilotImplementation');
      }
    }
    
    if (patterns.organizationalReadiness.score < 50) {
      if (!sections.includes('knowledgeManagement')) {
        sections.push('knowledgeManagement');
      }
    }
    
    // Sort sections in logical order
    const sectionOrder: PlaybookSection[] = [
      'strategicFoundation',
      'assessmentPlanning',
      'designPreparation',
      'pilotImplementation',
      'fullScaleImplementation',
      'monitoringOptimization',
      'governanceControl',
      'knowledgeManagement'
    ];
    
    return sections.sort((a, b) => 
      sectionOrder.indexOf(a) - sectionOrder.indexOf(b)
    );
  }

  /**
   * Generate content for a specific section
   */
  private async generateSectionContent(
    sectionId: PlaybookSection,
    context: SessionContext,
    patterns: PatternRecognition,
    userProfile: UserProfile
  ): Promise<SectionContent> {
    const definition = this.sectionDefinitions[sectionId];
    
    // Build adaptive prompt for section generation
    const adaptiveResult = await adaptivePromptService.generateAdaptivePrompt(
      'playbook-section-generation',
      userProfile,
      context.sessionId as any,
      {
        sectionId,
        sectionDefinition: definition,
        patterns,
        responsesSummary: this.summarizeRelevantResponses(context, sectionId)
      }
    );
    
    // Generate section content using AI
    const systemPrompt = `You are creating a comprehensive playbook section for AI implementation.
    
${adaptiveResult.prompt}

Section: ${definition.title}
Description: ${definition.description}

Generate detailed, actionable content that:
1. Is specific to ${userProfile.industry || 'the'} industry
2. Addresses identified concerns: ${patterns.concernPatterns.map(c => c.concern).join(', ')}
3. Leverages strengths: ${patterns.organizationalReadiness.strengths.join(', ')}
4. Fills gaps: ${patterns.organizationalReadiness.gaps.join(', ')}
5. Uses first-principles thinking
6. Provides step-by-step guidance

Format the response as JSON with the exact structure needed for the section.`;

    const userMessage = `Create the ${definition.title} section based on these responses:
${JSON.stringify(this.summarizeRelevantResponses(context, sectionId), null, 2)}

Organizational readiness: ${patterns.organizationalReadiness.score}/100
Key stakeholders: ${JSON.stringify(patterns.stakeholderDynamics)}`;

    const response = await claudeService.sendMessage(
      [{ role: 'user', content: userMessage }],
      systemPrompt
    );
    
    // Parse and structure the response
    try {
      const parsed = JSON.parse(response.content);
      return this.structureSectionContent(sectionId, definition.title, parsed, patterns);
    } catch {
      // Fallback to template-based generation
      return this.generateTemplateSectionContent(
        sectionId,
        definition.title,
        context,
        patterns,
        userProfile
      );
    }
  }

  /**
   * Summarize responses relevant to a section
   */
  private summarizeRelevantResponses(
    context: SessionContext,
    sectionId: PlaybookSection
  ): Record<string, any> {
    const definition = this.sectionDefinitions[sectionId];
    const relevant: Record<string, any> = {};
    
    // Filter responses by trigger themes
    for (const response of context.responses) {
      const questionLower = response.question.toLowerCase();
      const answerLower = JSON.stringify(response.answer).toLowerCase();
      
      for (const theme of definition.triggerThemes) {
        if (questionLower.includes(theme) || answerLower.includes(theme)) {
          relevant[response.question] = response.answer;
          break;
        }
      }
    }
    
    // Add specific required responses
    for (const required of definition.requiredResponses) {
      const matchingResponse = context.responses.find(r => 
        r.question.toLowerCase().includes(required)
      );
      if (matchingResponse) {
        relevant[matchingResponse.question] = matchingResponse.answer;
      }
    }
    
    return relevant;
  }

  /**
   * Structure section content from AI response
   */
  private structureSectionContent(
    sectionId: PlaybookSection,
    title: string,
    aiContent: any,
    patterns: PatternRecognition
  ): SectionContent {
    return {
      sectionId,
      title,
      executiveSummary: aiContent.executiveSummary || `Key section covering ${title.toLowerCase()}`,
      keyObjectives: aiContent.keyObjectives || [
        `Define ${title.toLowerCase()} requirements`,
        `Establish clear success criteria`,
        `Align stakeholders on approach`
      ],
      detailedContent: {
        overview: aiContent.overview || `This section provides comprehensive guidance on ${title.toLowerCase()}.`,
        steps: aiContent.steps || this.generateDefaultSteps(sectionId),
        deliverables: aiContent.deliverables || this.generateDefaultDeliverables(sectionId),
        risks: aiContent.risks || this.generateDefaultRisks(sectionId, patterns),
        dependencies: aiContent.dependencies || []
      },
      stakeholderGuidance: {
        champions: patterns.stakeholderDynamics.champions.slice(0, 3),
        skeptics: patterns.stakeholderDynamics.skeptics.slice(0, 3),
        decisionMakers: patterns.stakeholderDynamics.decisionMakers.slice(0, 3)
      },
      industrySpecific: aiContent.industrySpecific || [],
      bestPractices: aiContent.bestPractices || this.generateBestPractices(sectionId),
      commonPitfalls: aiContent.commonPitfalls || this.generateCommonPitfalls(sectionId),
      resources: aiContent.resources || this.generateResources(sectionId),
      metrics: aiContent.metrics || this.generateMetrics(sectionId)
    };
  }

  /**
   * Generate template-based section content as fallback
   */
  private generateTemplateSectionContent(
    sectionId: PlaybookSection,
    title: string,
    context: SessionContext,
    patterns: PatternRecognition,
    userProfile: UserProfile
  ): SectionContent {
    const definition = this.sectionDefinitions[sectionId];
    
    return {
      sectionId,
      title,
      executiveSummary: `This section addresses ${definition.description.toLowerCase()} for your ${userProfile.industry || 'organization'}.`,
      keyObjectives: this.generateObjectivesForSection(sectionId, context),
      detailedContent: {
        overview: definition.description,
        steps: this.generateDefaultSteps(sectionId),
        deliverables: this.generateDefaultDeliverables(sectionId),
        risks: this.generateDefaultRisks(sectionId, patterns),
        dependencies: this.generateDependencies(sectionId, context)
      },
      stakeholderGuidance: {
        champions: patterns.stakeholderDynamics.champions.slice(0, 3),
        skeptics: patterns.stakeholderDynamics.skeptics.slice(0, 3),
        decisionMakers: patterns.stakeholderDynamics.decisionMakers.slice(0, 3)
      },
      industrySpecific: this.generateIndustrySpecific(sectionId, userProfile),
      bestPractices: this.generateBestPractices(sectionId),
      commonPitfalls: this.generateCommonPitfalls(sectionId),
      resources: this.generateResources(sectionId),
      metrics: this.generateMetrics(sectionId)
    };
  }

  /**
   * Generate objectives for a section
   */
  private generateObjectivesForSection(
    sectionId: PlaybookSection,
    context: SessionContext
  ): string[] {
    const baseObjectives: Record<PlaybookSection, string[]> = {
      strategicFoundation: [
        'Establish clear AI vision aligned with organizational mission',
        'Define success criteria and expected outcomes',
        'Secure stakeholder buy-in and commitment'
      ],
      assessmentPlanning: [
        'Evaluate current technological capabilities',
        'Identify gaps and improvement opportunities',
        'Prioritize initiatives based on impact and feasibility'
      ],
      designPreparation: [
        'Design solution architecture meeting requirements',
        'Plan integration with existing systems',
        'Prepare change management approach'
      ],
      pilotImplementation: [
        'Validate solution effectiveness with controlled pilot',
        'Gather user feedback and refine approach',
        'Build confidence for full-scale rollout'
      ],
      fullScaleImplementation: [
        'Execute phased rollout across organization',
        'Deliver comprehensive training programs',
        'Ensure smooth transition and adoption'
      ],
      monitoringOptimization: [
        'Establish KPI tracking and reporting',
        'Implement continuous improvement processes',
        'Optimize based on performance data'
      ],
      governanceControl: [
        'Implement governance and oversight structures',
        'Ensure compliance with regulations',
        'Manage risks and maintain security'
      ],
      knowledgeManagement: [
        'Document processes and best practices',
        'Build organizational AI capabilities',
        'Enable knowledge transfer and scaling'
      ]
    };
    
    return baseObjectives[sectionId] || ['Define objectives', 'Plan execution', 'Measure success'];
  }

  /**
   * Generate default steps for a section
   */
  private generateDefaultSteps(sectionId: PlaybookSection): SectionContent['detailedContent']['steps'] {
    const stepTemplates: Record<PlaybookSection, any[]> = {
      strategicFoundation: [
        {
          title: 'Vision Workshop',
          description: 'Conduct stakeholder workshop to define AI vision',
          actions: ['Schedule workshop', 'Prepare materials', 'Facilitate discussion', 'Document outcomes'],
          timeline: 'Week 1-2',
          responsibilities: ['Leadership team', 'AI champion', 'Key stakeholders'],
          successCriteria: ['Clear vision statement', 'Stakeholder alignment', 'Success metrics defined']
        }
      ],
      assessmentPlanning: [
        {
          title: 'Current State Analysis',
          description: 'Document existing processes and technologies',
          actions: ['Inventory systems', 'Map processes', 'Identify pain points', 'Assess capabilities'],
          timeline: 'Week 3-4',
          responsibilities: ['IT team', 'Process owners', 'External consultants'],
          successCriteria: ['Complete inventory', 'Process maps created', 'Gap analysis complete']
        }
      ],
      // Add more as needed...
      designPreparation: [],
      pilotImplementation: [],
      fullScaleImplementation: [],
      monitoringOptimization: [],
      governanceControl: [],
      knowledgeManagement: []
    };
    
    return stepTemplates[sectionId] || [{
      title: 'Implementation Step',
      description: 'Execute key activities for this phase',
      actions: ['Plan', 'Execute', 'Review'],
      timeline: '2-4 weeks',
      responsibilities: ['Project team'],
      successCriteria: ['Objectives met']
    }];
  }

  /**
   * Generate default deliverables
   */
  private generateDefaultDeliverables(sectionId: PlaybookSection): string[] {
    const deliverables: Record<PlaybookSection, string[]> = {
      strategicFoundation: [
        'AI Vision Statement',
        'Stakeholder Map',
        'Success Criteria Document'
      ],
      assessmentPlanning: [
        'Current State Assessment Report',
        'Gap Analysis',
        'Prioritized Initiative List'
      ],
      designPreparation: [
        'Solution Architecture Document',
        'Integration Plan',
        'Change Management Strategy'
      ],
      pilotImplementation: [
        'Pilot Plan',
        'Test Results Report',
        'Lessons Learned Document'
      ],
      fullScaleImplementation: [
        'Rollout Plan',
        'Training Materials',
        'Communication Plan'
      ],
      monitoringOptimization: [
        'KPI Dashboard',
        'Performance Reports',
        'Optimization Recommendations'
      ],
      governanceControl: [
        'Governance Framework',
        'Risk Register',
        'Compliance Checklist'
      ],
      knowledgeManagement: [
        'Process Documentation',
        'Knowledge Base',
        'Training Curriculum'
      ]
    };
    
    return deliverables[sectionId] || ['Section deliverables'];
  }

  /**
   * Generate default risks
   */
  private generateDefaultRisks(
    sectionId: PlaybookSection,
    patterns: PatternRecognition
  ): SectionContent['detailedContent']['risks'] {
    const risks: SectionContent['detailedContent']['risks'] = [];
    
    // Add section-specific risks
    if (sectionId === 'fullScaleImplementation' && 
        patterns.concernPatterns.some(c => c.concern === 'adoption resistance')) {
      risks.push({
        risk: 'User adoption resistance',
        likelihood: 'medium',
        impact: 'high',
        mitigation: 'Implement comprehensive change management and training programs'
      });
    }
    
    if (sectionId === 'governanceControl') {
      risks.push({
        risk: 'Compliance violations',
        likelihood: 'low',
        impact: 'high',
        mitigation: 'Establish clear governance policies and regular audits'
      });
    }
    
    // Add general risk if none specific
    if (risks.length === 0) {
      risks.push({
        risk: 'Timeline delays',
        likelihood: 'medium',
        impact: 'medium',
        mitigation: 'Build buffer time and have contingency plans'
      });
    }
    
    return risks;
  }

  /**
   * Generate dependencies
   */
  private generateDependencies(
    sectionId: PlaybookSection,
    context: SessionContext
  ): string[] {
    const dependencies: string[] = [];
    
    // Add common dependencies
    if (sectionId === 'fullScaleImplementation') {
      dependencies.push('Successful pilot completion', 'Training materials ready', 'IT infrastructure prepared');
    }
    
    if (sectionId === 'pilotImplementation') {
      dependencies.push('Solution design approved', 'Pilot users identified', 'Success criteria defined');
    }
    
    return dependencies;
  }

  /**
   * Generate industry-specific guidance
   */
  private generateIndustrySpecific(
    sectionId: PlaybookSection,
    userProfile: UserProfile
  ): string[] {
    const guidance: string[] = [];
    
    if (userProfile.industry === 'non-profit' && sectionId === 'strategicFoundation') {
      guidance.push(
        'Align AI initiatives with mission impact metrics',
        'Consider donor transparency requirements',
        'Plan for volunteer training and engagement'
      );
    }
    
    if (userProfile.industry === 'healthcare' && sectionId === 'governanceControl') {
      guidance.push(
        'Ensure HIPAA compliance in all AI applications',
        'Implement clinical validation processes',
        'Address medical ethics committee requirements'
      );
    }
    
    return guidance;
  }

  /**
   * Generate best practices
   */
  private generateBestPractices(sectionId: PlaybookSection): string[] {
    const practices: Record<PlaybookSection, string[]> = {
      strategicFoundation: [
        'Start with clear, measurable objectives',
        'Ensure executive sponsorship',
        'Communicate vision consistently'
      ],
      assessmentPlanning: [
        'Be honest about current capabilities',
        'Involve all stakeholders in assessment',
        'Prioritize quick wins alongside strategic initiatives'
      ],
      designPreparation: [
        'Design for scalability from the start',
        'Plan for integration challenges',
        'Build in flexibility for future changes'
      ],
      pilotImplementation: [
        'Start small with engaged users',
        'Measure everything during pilot',
        'Be prepared to pivot based on feedback'
      ],
      fullScaleImplementation: [
        'Phase rollout to manage risk',
        'Over-communicate during transition',
        'Provide multiple support channels'
      ],
      monitoringOptimization: [
        'Establish baselines before changes',
        'Automate monitoring where possible',
        'Review and adjust KPIs regularly'
      ],
      governanceControl: [
        'Document all decisions and policies',
        'Implement regular audit cycles',
        'Maintain transparency in AI operations'
      ],
      knowledgeManagement: [
        'Document while doing, not after',
        'Create multiple knowledge formats',
        'Encourage knowledge sharing culture'
      ]
    };
    
    return practices[sectionId] || ['Follow industry best practices'];
  }

  /**
   * Generate common pitfalls
   */
  private generateCommonPitfalls(sectionId: PlaybookSection): string[] {
    const pitfalls: Record<PlaybookSection, string[]> = {
      strategicFoundation: [
        'Lack of clear success metrics',
        'Insufficient stakeholder engagement',
        'Overly ambitious initial scope'
      ],
      assessmentPlanning: [
        'Underestimating current technical debt',
        'Ignoring cultural readiness',
        'Focusing only on technology, not people'
      ],
      designPreparation: [
        'Over-engineering the solution',
        'Neglecting user experience',
        'Insufficient integration planning'
      ],
      pilotImplementation: [
        'Choosing wrong pilot group',
        'Insufficient pilot duration',
        'Poor feedback collection'
      ],
      fullScaleImplementation: [
        'Moving too fast without preparation',
        'Inadequate training programs',
        'Poor communication of changes'
      ],
      monitoringOptimization: [
        'Measuring wrong metrics',
        'Ignoring negative feedback',
        'Optimization without clear goals'
      ],
      governanceControl: [
        'Overly rigid policies',
        'Insufficient oversight',
        'Reactive rather than proactive approach'
      ],
      knowledgeManagement: [
        'Documentation as afterthought',
        'Knowledge silos',
        'No knowledge retention strategy'
      ]
    };
    
    return pitfalls[sectionId] || ['Avoid common implementation mistakes'];
  }

  /**
   * Generate resources
   */
  private generateResources(sectionId: PlaybookSection): SectionContent['resources'] {
    const baseResources: SectionContent['resources'] = [
      {
        type: 'template',
        title: `${this.sectionDefinitions[sectionId].title} Template`,
        description: 'Customizable template for this phase'
      },
      {
        type: 'checklist',
        title: `${this.sectionDefinitions[sectionId].title} Checklist`,
        description: 'Comprehensive checklist to ensure nothing is missed'
      }
    ];
    
    // Add section-specific resources
    if (sectionId === 'strategicFoundation') {
      baseResources.push({
        type: 'guide',
        title: 'AI Vision Workshop Facilitation Guide',
        description: 'Step-by-step guide for running vision workshops'
      });
    }
    
    return baseResources;
  }

  /**
   * Generate metrics
   */
  private generateMetrics(sectionId: PlaybookSection): SectionContent['metrics'] {
    const metrics: Record<PlaybookSection, SectionContent['metrics']> = {
      strategicFoundation: [
        {
          metric: 'Stakeholder alignment score',
          baseline: '0%',
          target: '80%',
          measurementMethod: 'Stakeholder survey'
        }
      ],
      assessmentPlanning: [
        {
          metric: 'Process documentation coverage',
          baseline: 'Current state',
          target: '100% critical processes',
          measurementMethod: 'Documentation audit'
        }
      ],
      designPreparation: [
        {
          metric: 'Design approval rate',
          baseline: 'N/A',
          target: '90% first-pass approval',
          measurementMethod: 'Review committee feedback'
        }
      ],
      pilotImplementation: [
        {
          metric: 'Pilot user satisfaction',
          baseline: 'Pre-pilot survey',
          target: '8+ NPS score',
          measurementMethod: 'User feedback surveys'
        }
      ],
      fullScaleImplementation: [
        {
          metric: 'Adoption rate',
          baseline: '0%',
          target: '80% within 3 months',
          measurementMethod: 'Usage analytics'
        }
      ],
      monitoringOptimization: [
        {
          metric: 'Performance improvement',
          baseline: 'Initial metrics',
          target: '20% improvement',
          measurementMethod: 'KPI dashboard'
        }
      ],
      governanceControl: [
        {
          metric: 'Compliance score',
          baseline: 'Initial assessment',
          target: '100% compliance',
          measurementMethod: 'Audit results'
        }
      ],
      knowledgeManagement: [
        {
          metric: 'Knowledge base utilization',
          baseline: '0 views',
          target: '80% team accessing monthly',
          measurementMethod: 'Analytics tracking'
        }
      ]
    };
    
    return metrics[sectionId] || [{
      metric: 'Section completion',
      baseline: '0%',
      target: '100%',
      measurementMethod: 'Project tracking'
    }];
  }

  /**
   * Generate executive summary
   */
  private async generateExecutiveSummary(
    sections: SectionContent[],
    context: SessionContext,
    userProfile: UserProfile
  ): Promise<string> {
    const systemPrompt = `Generate an executive summary for an AI implementation playbook.
    
Industry: ${userProfile.industry || 'General'}
Organization Size: ${userProfile.organizationSize || 'Medium'}
Primary Goals: ${userProfile.primaryGoals?.join(', ') || 'Organizational improvement'}

The summary should:
1. Highlight key objectives and expected outcomes
2. Summarize the implementation approach
3. Address main concerns and mitigation strategies
4. Provide timeline and resource overview
5. Be concise (2-3 paragraphs)`;

    const userMessage = `Sections included: ${sections.map(s => s.title).join(', ')}
Key themes: ${context.themes.join(', ')}
Total responses analyzed: ${context.responses.length}`;

    const response = await claudeService.sendMessage(
      [{ role: 'user', content: userMessage }],
      systemPrompt
    );
    
    return response.content;
  }

  /**
   * Generate implementation guidance
   */
  private async generateImplementationGuidance(
    sections: SectionContent[],
    context: SessionContext,
    patterns: PatternRecognition
  ): Promise<PlaybookStructure['implementation']> {
    // Calculate timeline based on sections and complexity
    const timelineWeeks = sections.length * 4; // Rough estimate: 4 weeks per section
    const timeline = `${timelineWeeks}-${timelineWeeks + 8} weeks`;
    
    // Estimate budget range
    const budgetFactors = {
      startup: '$10,000 - $50,000',
      smb: '$50,000 - $200,000',
      enterprise: '$200,000+'
    };
    const orgSize = context.userProfile.organizationSize?.toLowerCase() || 'smb';
    const budget = budgetFactors[orgSize as keyof typeof budgetFactors] || budgetFactors.smb;
    
    // Determine team structure
    const teamStructure = patterns.stakeholderDynamics.decisionMakers.length > 0
      ? `Led by ${patterns.stakeholderDynamics.decisionMakers[0]}, supported by cross-functional team`
      : 'Cross-functional team with executive sponsorship';
    
    // Identify quick wins
    const quickWins = sections
      .filter(s => s.sectionId === 'pilotImplementation' || s.sectionId === 'assessmentPlanning')
      .flatMap(s => s.keyObjectives)
      .slice(0, 3);
    
    // Extract long-term goals
    const longTermGoals = sections
      .filter(s => s.sectionId === 'monitoringOptimization' || s.sectionId === 'knowledgeManagement')
      .flatMap(s => s.keyObjectives)
      .slice(0, 3);
    
    return {
      timeline,
      budget,
      teamStructure,
      quickWins: quickWins.length > 0 ? quickWins : [
        'Complete current state assessment',
        'Identify pilot opportunity',
        'Build stakeholder alignment'
      ],
      longTermGoals: longTermGoals.length > 0 ? longTermGoals : [
        'Achieve full AI adoption',
        'Establish continuous improvement culture',
        'Build organizational AI capabilities'
      ]
    };
  }

  /**
   * Generate appendices
   */
  private generateAppendices(
    sections: SectionContent[],
    context: SessionContext
  ): PlaybookStructure['appendices'] {
    // Build glossary from technical terms
    const glossary: Record<string, string> = {
      'AI': 'Artificial Intelligence - Technology that enables machines to simulate human intelligence',
      'ML': 'Machine Learning - AI subset that enables systems to learn from data',
      'ROI': 'Return on Investment - Measure of profitability relative to cost',
      'KPI': 'Key Performance Indicator - Metric used to evaluate success',
      'API': 'Application Programming Interface - Allows different software to communicate',
      'NLP': 'Natural Language Processing - AI that understands human language'
    };
    
    // Compile references
    const references = [
      'Industry best practices for AI implementation',
      'Organizational change management frameworks',
      'AI ethics and governance guidelines',
      ...sections.flatMap(s => s.bestPractices).slice(0, 5)
    ];
    
    // List templates
    const templates = sections.flatMap(s => 
      s.resources
        .filter(r => r.type === 'template')
        .map(r => r.title)
    );
    
    return {
      glossary,
      references,
      templates
    };
  }

  /**
   * Generate playbook title
   */
  private generatePlaybookTitle(
    userProfile: UserProfile,
    context: SessionContext
  ): string {
    const industry = userProfile.industry || 'Organization';
    const initiative = context.userProfile.primaryGoals?.[0] || 'AI Implementation';
    
    return `${industry} ${initiative} Playbook`;
  }

  /**
   * Export playbook to markdown format
   */
  async exportToMarkdown(playbook: PlaybookStructure): Promise<string> {
    const sections: string[] = [];
    
    // Title and executive summary
    sections.push(`# ${playbook.title}\n`);
    sections.push(`## Executive Summary\n\n${playbook.executiveSummary}\n`);
    
    // Implementation overview
    sections.push('## Implementation Overview\n');
    sections.push(`- **Timeline**: ${playbook.implementation.timeline}`);
    sections.push(`- **Budget**: ${playbook.implementation.budget}`);
    sections.push(`- **Team Structure**: ${playbook.implementation.teamStructure}\n`);
    
    // Quick wins
    sections.push('### Quick Wins\n');
    playbook.implementation.quickWins.forEach(win => 
      sections.push(`- ${win}`)
    );
    sections.push('');
    
    // Sections
    for (const section of playbook.sections) {
      sections.push(`## ${section.title}\n`);
      sections.push(`### Summary\n${section.executiveSummary}\n`);
      
      sections.push('### Key Objectives');
      section.keyObjectives.forEach(obj => 
        sections.push(`- ${obj}`)
      );
      sections.push('');
      
      sections.push('### Implementation Steps');
      section.detailedContent.steps.forEach((step, index) => {
        sections.push(`\n#### Step ${index + 1}: ${step.title}`);
        sections.push(step.description);
        sections.push(`- **Timeline**: ${step.timeline}`);
        sections.push(`- **Responsibilities**: ${step.responsibilities.join(', ')}`);
      });
      
      sections.push('\n### Deliverables');
      section.detailedContent.deliverables.forEach(del => 
        sections.push(`- ${del}`)
      );
      
      sections.push('\n### Best Practices');
      section.bestPractices.forEach(practice => 
        sections.push(`- ${practice}`)
      );
      
      sections.push('\n### Common Pitfalls to Avoid');
      section.commonPitfalls.forEach(pitfall => 
        sections.push(`- ${pitfall}`)
      );
      
      sections.push('\n---\n');
    }
    
    // Appendices
    sections.push('## Appendices\n');
    sections.push('### Glossary\n');
    Object.entries(playbook.appendices.glossary).forEach(([term, def]) => 
      sections.push(`- **${term}**: ${def}`)
    );
    
    return sections.join('\n');
  }
}

// Export singleton instance
export const playbookAssemblyService = new PlaybookAssemblyService();