/**
 * AI-Powered Playbook Generator
 * Replaces static generator with real Claude API integration
 * Uses sophisticated prompt templates and user context
 */

import { claudeService } from '@/lib/ai/services/claude.service'
import { promptTemplateService } from '@/lib/ai/templates/prompt-template.service'
import { PROMPT_TEMPLATES } from '@/lib/ai/templates/system-prompts'
import type { Answer, GeneratedPlaybook, PlaybookSection } from "../types"
import type { UserProfile } from '@prisma/client'

export interface AIGenerationOptions {
  userProfile?: UserProfile
  streaming?: boolean
  sections?: string[]
}

export interface AIGenerationProgress {
  currentSection: string
  completedSections: number
  totalSections: number
  estimatedTimeRemaining: number
}

export type AIGenerationCallback = (progress: AIGenerationProgress, content?: string) => void

/**
 * Generate playbook using real AI with user context
 */
export async function generateAIPlaybook(
  answers: Record<string, Answer>,
  options: AIGenerationOptions = {},
  onProgress?: AIGenerationCallback
): Promise<GeneratedPlaybook> {
  console.log('🤖 AI Generator Service: Starting playbook generation')
  console.log('📋 Answers received:', Object.keys(answers).length, 'questions')
  console.log('👤 User profile provided:', !!options.userProfile)
  
  const { userProfile, streaming = false } = options
  
  // Extract user context from answers and profile
  const organizationType = (answers.welcome?.value as string) || userProfile?.industry || "Organization"
  const primaryConcern = (answers.primary_concern?.value as string) || "AI Implementation"
  
  console.log('🏢 Organization type:', organizationType)
  console.log('🎯 Primary concern:', primaryConcern)
  
  const sections: PlaybookSection[] = []
  const sectionGenerators = [
    () => generateExecutiveSummaryWithAI(answers, userProfile),
    () => generateImplementationStrategyWithAI(answers, userProfile), 
    () => generateRiskManagementWithAI(answers, userProfile),
    () => generateTechnicalRequirementsWithAI(answers, userProfile),
    () => generateTrainingPlanWithAI(answers, userProfile),
    () => generateGovernanceFrameworkWithAI(answers, userProfile),
    () => generateSuccessMetricsWithAI(answers, userProfile),
    () => generateNextStepsWithAI(answers, userProfile),
  ]

  const totalSections = sectionGenerators.length

  // Generate each section with AI
  for (let i = 0; i < sectionGenerators.length; i++) {
    const sectionName = getSectionName(i)
    
    // Progress callback
    onProgress?.({
      currentSection: sectionName,
      completedSections: i,
      totalSections,
      estimatedTimeRemaining: (totalSections - i) * 10 // ~10 seconds per section
    })

    try {
      const section = await sectionGenerators[i]()
      sections.push(section)
    } catch (error) {
      console.error(`Failed to generate section ${sectionName} with AI:`, error)
      
      // Fallback to enhanced static content
      const fallbackSection = getFallbackSection(i, answers, userProfile)
      sections.push(fallbackSection)
    }
  }

  // Final progress update
  onProgress?.({
    currentSection: "Complete",
    completedSections: totalSections,
    totalSections,
    estimatedTimeRemaining: 0
  })

  return {
    title: `AI Implementation Playbook for ${organizationType}`,
    sections,
    metadata: {
      organizationType,
      primaryConcern,
      generatedAt: new Date(),
      generatedWith: 'claude-ai',
      userProfile: userProfile ? {
        industry: userProfile.industry,
        role: userProfile.role,
        organizationSize: userProfile.organizationSize,
        techComfortLevel: userProfile.techComfortLevel
      } : undefined
    },
  }
}

/**
 * Generate Executive Summary using AI with proper template system
 */
async function generateExecutiveSummaryWithAI(
  answers: Record<string, Answer>,
  userProfile?: UserProfile
): Promise<PlaybookSection> {
  try {
    // Use the sophisticated playbook section generation template
    const compiledPrompt = await promptTemplateService.compileTemplate(
      PROMPT_TEMPLATES.PLAYBOOK_SECTION,
      {
        sectionDefinition: {
          title: "Executive Summary",
          description: "Comprehensive overview of the AI implementation initiative, key objectives, and expected outcomes"
        },
        responsesSummary: JSON.stringify(answers),
        patterns: {
          recurringThemes: extractThemesFromAnswers(answers),
          concernPatterns: extractConcernsFromAnswers(answers),
          organizationalReadiness: {
            score: calculateReadinessScore(answers, userProfile),
            strengths: extractStrengths(answers, userProfile),
            gaps: extractGaps(answers, userProfile)
          }
        }
      },
      userProfile
    )

    // Use the compiled template as the system prompt and build contextual user message
    const userMessage = buildExecutiveSummaryUserMessage(answers, userProfile)
    
    console.log('🔥 Making Claude API call for Executive Summary')
    const response = await claudeService.sendMessage(
      [{ role: 'user', content: userMessage }],
      compiledPrompt.prompt
    )
    console.log('✨ Claude API response received for Executive Summary')

    return parseAIResponse(response.content, "Executive Summary")
  } catch (error) {
    console.error('Failed to generate Executive Summary with AI:', error)
    throw error
  }
}

/**
 * Generate Implementation Strategy using AI
 */
async function generateImplementationStrategyWithAI(
  answers: Record<string, Answer>,
  userProfile?: UserProfile
): Promise<PlaybookSection> {
  try {
    const integrationScope = answers.integration_scope?.value as string
    const organizationSize = userProfile?.organizationSize || "unknown"
    
    const response = await claudeService.sendMessage(
      [{ role: 'user', content: buildImplementationStrategyPrompt(answers, userProfile, integrationScope) }],
      buildStrategySystemPrompt(userProfile, organizationSize)
    )

    return parseAIResponse(response.content, "Implementation Strategy")
  } catch (error) {
    console.error('Failed to generate Implementation Strategy with AI:', error)
    throw error
  }
}

/**
 * Generate Risk Management using AI
 */
async function generateRiskManagementWithAI(
  answers: Record<string, Answer>,
  userProfile?: UserProfile
): Promise<PlaybookSection> {
  try {
    const securityMeasures = answers.security_measures?.value as string[]
    const auditRequirements = answers.audit_requirements?.value as string[]
    
    const response = await claudeService.sendMessage(
      [{ role: 'user', content: buildRiskManagementPrompt(answers, userProfile, securityMeasures, auditRequirements) }],
      buildRiskSystemPrompt(userProfile)
    )

    return parseAIResponse(response.content, "Risk Management & Compliance")
  } catch (error) {
    console.error('Failed to generate Risk Management with AI:', error)
    throw error
  }
}

/**
 * Generate Technical Requirements using AI
 */
async function generateTechnicalRequirementsWithAI(
  answers: Record<string, Answer>, 
  userProfile?: UserProfile
): Promise<PlaybookSection> {
  try {
    const technicalReadiness = answers.technical_readiness?.value as number
    const organizationSize = userProfile?.organizationSize || 'unknown'
    
    const response = await claudeService.sendMessage(
      [{ role: 'user', content: buildTechnicalRequirementsPrompt(answers, userProfile, technicalReadiness) }],
      buildTechnicalSystemPrompt(userProfile, organizationSize)
    )

    return parseAIResponse(response.content, "Technical Requirements")
  } catch (error) {
    console.error('Failed to generate Technical Requirements with AI:', error)
    throw error
  }
}

/**
 * Generate Training Plan using AI
 */
async function generateTrainingPlanWithAI(
  answers: Record<string, Answer>, 
  userProfile?: UserProfile
): Promise<PlaybookSection> {
  try {
    const trainingApproach = answers.training_approach?.value as string
    const techComfortLevel = userProfile?.techComfortLevel || 5
    
    const response = await claudeService.sendMessage(
      [{ role: 'user', content: buildTrainingPlanPrompt(answers, userProfile, trainingApproach, techComfortLevel) }],
      buildTrainingSystemPrompt(userProfile)
    )

    return parseAIResponse(response.content, "Training & Change Management")
  } catch (error) {
    console.error('Failed to generate Training Plan with AI:', error)
    throw error
  }
}

/**
 * Generate Governance Framework using AI
 */
async function generateGovernanceFrameworkWithAI(
  answers: Record<string, Answer>, 
  userProfile?: UserProfile
): Promise<PlaybookSection> {
  try {
    const ethicsPriority = answers.ethics_framework?.value as number
    const dataGovernance = answers.data_governance?.value as string
    
    const response = await claudeService.sendMessage(
      [{ role: 'user', content: buildGovernancePrompt(answers, userProfile, ethicsPriority, dataGovernance) }],
      buildGovernanceSystemPrompt(userProfile)
    )

    return parseAIResponse(response.content, "Governance Framework")
  } catch (error) {
    console.error('Failed to generate Governance Framework with AI:', error)
    throw error
  }
}

/**
 * Generate Success Metrics using AI
 */
async function generateSuccessMetricsWithAI(
  answers: Record<string, Answer>, 
  userProfile?: UserProfile
): Promise<PlaybookSection> {
  try {
    const successMetrics = answers.success_metrics?.value as string[]
    const budgetFocus = answers.budget_focus?.value as string
    
    const response = await claudeService.sendMessage(
      [{ role: 'user', content: buildSuccessMetricsPrompt(answers, userProfile, successMetrics, budgetFocus) }],
      buildMetricsSystemPrompt(userProfile)
    )

    return parseAIResponse(response.content, "Success Metrics & KPIs")
  } catch (error) {
    console.error('Failed to generate Success Metrics with AI:', error)
    throw error
  }
}

/**
 * Generate Next Steps using AI
 */
async function generateNextStepsWithAI(
  answers: Record<string, Answer>, 
  userProfile?: UserProfile
): Promise<PlaybookSection> {
  try {
    const integrationScope = answers.integration_scope?.value as string
    const organizationSize = userProfile?.organizationSize || 'unknown'
    
    const response = await claudeService.sendMessage(
      [{ role: 'user', content: buildNextStepsPrompt(answers, userProfile, integrationScope, organizationSize) }],
      buildNextStepsSystemPrompt(userProfile)
    )

    return parseAIResponse(response.content, "Next Steps & Timeline")
  } catch (error) {
    console.error('Failed to generate Next Steps with AI:', error)
    throw error
  }
}

/**
 * Helper functions for AI user message building (templates handle system prompts)
 */
function buildExecutiveSummaryUserMessage(answers: Record<string, Answer>, userProfile?: UserProfile): string {
  const organizationType = answers.welcome?.value as string || userProfile?.industry || "organization"
  const primaryConcern = answers.primary_concern?.value as string || "AI implementation"
  
  return `Create an Executive Summary for: ${organizationType}
Primary Focus: ${primaryConcern}
Key Context: ${JSON.stringify(answers, null, 2)}`
}

function buildImplementationStrategyPrompt(
  answers: Record<string, Answer>, 
  userProfile?: UserProfile,
  integrationScope?: string
): string {
  return `Generate a detailed Implementation Strategy for AI deployment.

Integration Scope: ${integrationScope || 'Not specified'}
Organization: ${userProfile?.industry || 'General'} industry, ${userProfile?.organizationSize || 'Unknown'} size
Technical Readiness: ${userProfile?.techComfortLevel || 5}/10

Based on the scope "${integrationScope}", create a strategy that includes:
1. Phased rollout approach appropriate for their scope
2. Resource requirements and timeline
3. Risk mitigation specific to their integration approach
4. Success criteria and measurement methods
5. Stakeholder engagement plan

Questionnaire Context:
${JSON.stringify(answers, null, 2)}

Make the strategy specific to their integration scope and organizational context.`
}

function buildRiskManagementPrompt(
  answers: Record<string, Answer>,
  userProfile?: UserProfile,
  securityMeasures?: string[],
  auditRequirements?: string[]
): string {
  return `Generate comprehensive Risk Management framework for AI implementation.

Security Focus Areas: ${securityMeasures?.join(', ') || 'General security'}
Compliance Requirements: ${auditRequirements?.join(', ') || 'Standard compliance'}
Industry: ${userProfile?.industry || 'General'}

Create risk management content covering:
1. Data security and privacy risks specific to AI
2. Compliance considerations for their industry
3. Operational risks and mitigation strategies
4. Technical risks and contingency plans
5. Governance and oversight mechanisms

Address their specific security measures and audit requirements with concrete, actionable guidance.`
}

function buildStrategySystemPrompt(userProfile?: UserProfile, organizationSize?: string): string {
  const techLevel = userProfile?.techComfortLevel || 5
  const industry = userProfile?.industry || 'general business'
  
  return `You are an expert AI implementation strategist specializing in ${industry} organizations.
  
Create implementation strategies that are:
- Appropriate for ${organizationSize} organizations
- ${techLevel <= 4 ? 'Simple and business-focused' : techLevel >= 7 ? 'Technical and detailed' : 'Balanced technical and business'}
- Industry-specific for ${industry}
- Practical and actionable
- Risk-aware and realistic

Focus on concrete steps, timelines, and success metrics.`
}

function buildRiskSystemPrompt(userProfile?: UserProfile): string {
  const industry = userProfile?.industry || 'general business'
  
  return `You are a risk management expert specializing in AI implementations for ${industry} organizations.
  
Create risk frameworks that:
- Address industry-specific compliance requirements
- Include technical and operational risks
- Provide concrete mitigation strategies
- Consider stakeholder concerns
- Are appropriate for their organizational maturity

Be specific about implementation steps and monitoring approaches.`
}

/**
 * Additional prompt building functions for remaining sections
 */
function buildTechnicalRequirementsPrompt(
  answers: Record<string, Answer>,
  userProfile?: UserProfile,
  technicalReadiness?: number
): string {
  return `Generate detailed Technical Requirements for AI implementation.

Technical Readiness Level: ${technicalReadiness || 5}/10
Organization: ${userProfile?.industry || 'General'} industry, ${userProfile?.organizationSize || 'Unknown'} size
Current Infrastructure: ${technicalReadiness && technicalReadiness <= 5 ? 'Requires significant upgrades' : 'Solid foundation exists'}

Based on their technical readiness of ${technicalReadiness}/10, create requirements that include:
1. Infrastructure needs appropriate for their readiness level
2. AI platform requirements and deployment considerations
3. Integration capabilities with existing systems
4. Security and performance requirements
5. Scalability planning for future growth

Questionnaire Context:
${JSON.stringify(answers, null, 2)}

Make the requirements specific to their technical maturity and organizational context.`
}

function buildTrainingPlanPrompt(
  answers: Record<string, Answer>,
  userProfile?: UserProfile,
  trainingApproach?: string,
  techComfortLevel?: number
): string {
  return `Generate comprehensive Training & Change Management strategy for AI implementation.

Training Preference: ${trainingApproach || 'Not specified'}
Technical Comfort Level: ${techComfortLevel}/10
Organization: ${userProfile?.industry || 'General'} industry

Based on their preference for "${trainingApproach}" and tech comfort level ${techComfortLevel}/10, create a training plan that includes:
1. User training programs appropriate for their technical level
2. Change management strategies for their organization type
3. Stakeholder engagement approaches
4. Resistance management and adoption strategies
5. Skills development pathways

Address their specific training approach preference with concrete, actionable guidance.`
}

function buildGovernancePrompt(
  answers: Record<string, Answer>,
  userProfile?: UserProfile,
  ethicsPriority?: number,
  dataGovernance?: string
): string {
  return `Generate AI Governance Framework for implementation.

Ethics Priority: ${ethicsPriority || 5}/10
Data Governance Maturity: ${dataGovernance || 'Standard'}
Industry: ${userProfile?.industry || 'General'}

Create governance framework covering:
1. AI ethics committee structure and responsibilities
2. Policy development for AI use and decision-making
3. Data governance integration with AI systems
4. Oversight mechanisms and accountability
5. Compliance monitoring and reporting

Address their ethics priority level of ${ethicsPriority}/10 and current data governance state of "${dataGovernance}" with specific, implementable guidance.`
}

function buildSuccessMetricsPrompt(
  answers: Record<string, Answer>,
  userProfile?: UserProfile,
  successMetrics?: string[],
  budgetFocus?: string
): string {
  return `Generate Success Metrics & KPIs framework for AI implementation.

Key Success Areas: ${successMetrics?.join(', ') || 'General metrics'}
Budget Range: ${budgetFocus || 'Not specified'}
Organization: ${userProfile?.industry || 'General'} industry

Create metrics framework covering:
1. Business metrics aligned with their success focus areas
2. Technical metrics for AI system performance
3. ROI measurement approaches
4. User adoption and satisfaction metrics
5. Budget-appropriate measurement methods

Focus on their specified success areas: ${successMetrics?.join(', ') || 'comprehensive business outcomes'} with concrete measurement approaches suitable for their budget range.`
}

function buildNextStepsPrompt(
  answers: Record<string, Answer>,
  userProfile?: UserProfile,
  integrationScope?: string,
  organizationSize?: string
): string {
  return `Generate Next Steps & Timeline for AI implementation.

Integration Scope: ${integrationScope || 'Not specified'}
Organization Size: ${organizationSize}
Industry: ${userProfile?.industry || 'General'}

Create actionable timeline covering:
1. 30-day quick wins appropriate for their scope
2. 90-day foundation building phase
3. 6-month milestone planning
4. Long-term implementation roadmap
5. Resource allocation and responsibility assignment

Based on their integration scope of "${integrationScope}" and ${organizationSize} organization size, provide realistic timelines and achievable milestones.`
}

/**
 * System prompts for remaining sections
 */
function buildTechnicalSystemPrompt(userProfile?: UserProfile, organizationSize?: string): string {
  const industry = userProfile?.industry || 'general business'
  
  return `You are a technical architect specializing in AI infrastructure for ${industry} organizations.

Create technical requirements that are:
- Appropriate for ${organizationSize} organizations
- Industry-specific for ${industry}
- Practical and implementable
- Scalable and future-ready
- Cost-effective

Focus on concrete technical specifications, architecture decisions, and implementation guidance.`
}

function buildTrainingSystemPrompt(userProfile?: UserProfile): string {
  const industry = userProfile?.industry || 'general business'
  
  return `You are a change management expert specializing in AI adoption for ${industry} organizations.

Create training strategies that:
- Address industry-specific change challenges
- Consider organizational culture and readiness
- Provide concrete training curricula and methods
- Include stakeholder engagement approaches
- Focus on sustainable behavior change

Be specific about training delivery methods and change management tactics.`
}

function buildGovernanceSystemPrompt(userProfile?: UserProfile): string {
  const industry = userProfile?.industry || 'general business'
  
  return `You are an AI governance expert specializing in ${industry} organizations.

Create governance frameworks that:
- Address industry-specific regulatory requirements
- Include practical policy templates and procedures
- Provide clear accountability structures
- Consider ethical AI principles
- Are implementable without extensive bureaucracy

Focus on actionable governance mechanisms and oversight processes.`
}

function buildMetricsSystemPrompt(userProfile?: UserProfile): string {
  const industry = userProfile?.industry || 'general business'
  
  return `You are a business metrics expert specializing in AI ROI measurement for ${industry} organizations.

Create metrics frameworks that:
- Align with industry-specific success indicators
- Include both quantitative and qualitative measures
- Provide practical measurement methods
- Consider budget constraints and capabilities
- Focus on actionable insights

Be specific about measurement tools, frequencies, and reporting approaches.`
}

function buildNextStepsSystemPrompt(userProfile?: UserProfile): string {
  const industry = userProfile?.industry || 'general business'
  
  return `You are an implementation planning expert specializing in AI rollouts for ${industry} organizations.

Create implementation timelines that:
- Are realistic and achievable
- Consider industry-specific constraints and opportunities
- Include concrete milestones and deliverables
- Address resource requirements and dependencies
- Provide clear accountability and next actions

Focus on actionable steps, realistic timelines, and measurable outcomes.`
}

/**
 * Parse AI response into structured section format
 */
function parseAIResponse(content: string, title: string): PlaybookSection {
  // Try to parse structured content, fallback to simple format
  try {
    // Look for JSON structure in the response
    const jsonMatch = content.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      const parsed = JSON.parse(jsonMatch[0]);
      return {
        title,
        content: parsed.content || content,
        subsections: parsed.subsections || extractSubsections(content)
      };
    }
  } catch (error) {
    // If JSON parsing fails, extract content manually
  }

  // Extract subsections from markdown-style content
  const subsections = extractSubsections(content);
  
  return {
    title,
    content: extractMainContent(content),
    subsections
  };
}

function extractSubsections(content: string) {
  const subsections: Array<{ title: string; content: string }> = [];
  const lines = content.split('\n');
  let currentSubsection: { title: string; content: string } | null = null;

  for (const line of lines) {
    // Look for subsection headers (## or ###)
    const headerMatch = line.match(/^#{2,3}\s+(.+)$/);
    if (headerMatch) {
      // Save previous subsection if exists
      if (currentSubsection && currentSubsection.content.trim()) {
        subsections.push(currentSubsection);
      }
      
      // Start new subsection
      currentSubsection = {
        title: headerMatch[1].trim(),
        content: ''
      };
    } else if (currentSubsection && line.trim()) {
      // Add content to current subsection
      currentSubsection.content += line + '\n';
    }
  }

  // Add final subsection
  if (currentSubsection && currentSubsection.content.trim()) {
    subsections.push(currentSubsection);
  }

  return subsections;
}

function extractMainContent(content: string): string {
  const lines = content.split('\n');
  const mainContent: string[] = [];

  for (const line of lines) {
    // Skip headers but include other content
    if (!line.match(/^#{2,3}\s+/)) {
      mainContent.push(line);
    }
  }

  return mainContent.join('\n').trim();
}

/**
 * Helper functions for context extraction
 */
function extractThemesFromAnswers(answers: Record<string, Answer>): Array<{theme: string, sentiment: string}> {
  const themes: Array<{theme: string, sentiment: string}> = [];
  
  if (answers.primary_concern?.value) {
    themes.push({ theme: answers.primary_concern.value as string, sentiment: 'concerned' });
  }
  
  if (answers.integration_scope?.value) {
    themes.push({ theme: 'Integration Scope: ' + answers.integration_scope.value, sentiment: 'focused' });
  }
  
  return themes;
}

function extractConcernsFromAnswers(answers: Record<string, Answer>): Array<{concern: string, severity: string}> {
  const concerns: Array<{concern: string, severity: string}> = [];
  
  if (answers.primary_concern?.value) {
    concerns.push({ 
      concern: answers.primary_concern.value as string, 
      severity: 'high' 
    });
  }
  
  return concerns;
}

function calculateReadinessScore(answers: Record<string, Answer>, userProfile?: UserProfile): number {
  let score = 50; // Base score
  
  // Technical readiness
  const techComfort = userProfile?.techComfortLevel || 5;
  score += (techComfort - 5) * 5;
  
  // Add other factors based on answers
  if (answers.technical_readiness?.value) {
    const techReadiness = answers.technical_readiness.value as number;
    score += (techReadiness - 5) * 3;
  }
  
  return Math.max(0, Math.min(100, score));
}

function extractStrengths(answers: Record<string, Answer>, userProfile?: UserProfile): string[] {
  const strengths: string[] = [];
  
  if (userProfile?.techComfortLevel && userProfile.techComfortLevel >= 7) {
    strengths.push('High technical comfort level');
  }
  
  if (answers.data_governance?.value === 'Yes, comprehensive policies') {
    strengths.push('Existing data governance framework');
  }
  
  return strengths;
}

function extractGaps(answers: Record<string, Answer>, userProfile?: UserProfile): string[] {
  const gaps: string[] = [];
  
  if (!userProfile?.techComfortLevel || userProfile.techComfortLevel <= 4) {
    gaps.push('Technical skills development needed');
  }
  
  if (answers.data_governance?.value === 'Minimal policies') {
    gaps.push('Data governance policies need development');
  }
  
  return gaps;
}

/**
 * Utility functions
 */
function getSectionName(index: number): string {
  const names = [
    'Executive Summary',
    'Implementation Strategy', 
    'Risk Management',
    'Technical Requirements',
    'Training Plan',
    'Governance Framework',
    'Success Metrics',
    'Next Steps'
  ];
  return names[index] || `Section ${index + 1}`;
}

function getFallbackSection(index: number, answers: Record<string, Answer>, userProfile?: UserProfile): PlaybookSection {
  // Enhanced static content with user context as fallback
  const sectionName = getSectionName(index);
  const organizationType = answers.welcome?.value as string || userProfile?.industry || "organization";
  
  return {
    title: sectionName,
    content: `This ${sectionName.toLowerCase()} section has been customized for your ${organizationType} based on your questionnaire responses. Due to a temporary AI service issue, this section uses enhanced template content with your specific context integrated.`,
    subsections: [
      {
        title: "Context-Aware Guidance",
        content: `Tailored recommendations for ${organizationType} in the ${userProfile?.industry || 'general business'} sector.`
      }
    ]
  };
}