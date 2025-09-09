/**
 * Prompt Template Management Service
 * Handles dynamic prompt generation with variable substitution,
 * conditional logic, and A/B testing capabilities
 */

import { PrismaClient, AIPromptTemplate, UserProfile } from '@prisma/client';
import { z } from 'zod';

// Types
export interface PromptVariables {
  industry?: string;
  role?: string;
  organizationSize?: string;
  techComfortLevel?: number;
  riskTolerance?: number;
  primaryGoals?: string[];
  challenges?: string[];
  currentQuestion?: string;
  previousResponses?: Array<{
    question: string;
    answer: string;
  }>;
  customVariables?: Record<string, any>;
}

export interface PromptCondition {
  field: string;
  operator: 'equals' | 'contains' | 'gt' | 'lt' | 'gte' | 'lte' | 'in' | 'exists';
  value: any;
}

export interface ConditionalSection {
  conditions: PromptCondition[];
  logic: 'AND' | 'OR';
  content: string;
}

export interface PromptTemplateConfig {
  name: string;
  category: string;
  template: string;
  variables: string[];
  conditions?: ConditionalSection[];
  version: string;
  testGroup?: string;
}

export interface ProcessedPrompt {
  prompt: string;
  metadata: {
    templateId: string;
    templateName: string;
    version: string;
    variablesUsed: string[];
    conditionsApplied: number;
    testGroup?: string;
  };
}

/**
 * Prompt Template Service Class
 */
export class PromptTemplateService {
  private prisma: PrismaClient;
  private templateCache: Map<string, AIPromptTemplate> = new Map();
  private cacheExpiryMs: number = 3600000; // 1 hour
  private lastCacheUpdate: number = 0;

  constructor(prisma: PrismaClient) {
    this.prisma = prisma;
  }

  /**
   * Create a new prompt template
   */
  async createTemplate(config: PromptTemplateConfig): Promise<AIPromptTemplate> {
    const template = await this.prisma.aIPromptTemplate.create({
      data: {
        name: config.name,
        category: config.category,
        template: config.template,
        variables: config.variables,
        conditions: config.conditions || {},
        version: config.version,
        testGroup: config.testGroup,
        isActive: true,
      },
    });

    // Clear cache
    this.templateCache.clear();
    
    return template;
  }

  /**
   * Get template by name or ID
   */
  async getTemplate(nameOrId: string): Promise<AIPromptTemplate | null> {
    // Check cache first
    if (this.templateCache.has(nameOrId)) {
      return this.templateCache.get(nameOrId)!;
    }

    const template = await this.prisma.aIPromptTemplate.findFirst({
      where: {
        OR: [
          { id: nameOrId },
          { name: nameOrId },
        ],
        isActive: true,
      },
    });

    if (template) {
      this.templateCache.set(nameOrId, template);
      this.templateCache.set(template.id, template);
      this.templateCache.set(template.name, template);
    }

    return template;
  }

  /**
   * Process a template with variables
   */
  async processTemplate(
    templateName: string,
    variables: PromptVariables,
    userProfile?: UserProfile | null
  ): Promise<ProcessedPrompt> {
    const template = await this.getTemplate(templateName);
    
    if (!template) {
      throw new Error(`Template not found: ${templateName}`);
    }

    // Merge user profile data with variables
    const mergedVariables = this.mergeVariables(variables, userProfile);
    
    // Process the template
    let processedContent = template.template;
    const usedVariables: string[] = [];
    let conditionsApplied = 0;

    // Replace variables
    processedContent = this.replaceVariables(processedContent, mergedVariables, usedVariables);

    // Process conditional sections
    if (template.conditions && typeof template.conditions === 'object') {
      const result = this.processConditions(
        processedContent,
        template.conditions as any,
        mergedVariables
      );
      processedContent = result.content;
      conditionsApplied = result.conditionsApplied;
    }

    // Clean up the prompt
    processedContent = this.cleanPrompt(processedContent);

    return {
      prompt: processedContent,
      metadata: {
        templateId: template.id,
        templateName: template.name,
        version: template.version,
        variablesUsed: usedVariables,
        conditionsApplied,
        testGroup: template.testGroup || undefined,
      },
    };
  }

  /**
   * Merge user profile data with provided variables
   */
  private mergeVariables(
    variables: PromptVariables,
    userProfile?: UserProfile | null
  ): PromptVariables {
    if (!userProfile) {
      return variables;
    }

    return {
      industry: variables.industry || userProfile.industry || undefined,
      role: variables.role || userProfile.role || undefined,
      organizationSize: variables.organizationSize || userProfile.organizationSize || undefined,
      techComfortLevel: variables.techComfortLevel ?? userProfile.techComfortLevel ?? undefined,
      riskTolerance: variables.riskTolerance ?? userProfile.riskTolerance ?? undefined,
      primaryGoals: variables.primaryGoals || userProfile.primaryGoals || [],
      challenges: variables.challenges || userProfile.challenges || [],
      currentQuestion: variables.currentQuestion,
      previousResponses: variables.previousResponses,
      customVariables: {
        ...((userProfile.preferences as any) || {}),
        ...(variables.customVariables || {}),
      },
    };
  }

  /**
   * Replace variables in template
   */
  private replaceVariables(
    template: string,
    variables: PromptVariables,
    usedVariables: string[]
  ): string {
    let processed = template;

    // Standard variables
    const standardVars: Record<string, any> = {
      industry: variables.industry,
      role: variables.role,
      organizationSize: variables.organizationSize,
      techComfortLevel: variables.techComfortLevel,
      riskTolerance: variables.riskTolerance,
      currentQuestion: variables.currentQuestion,
    };

    // Replace standard variables
    for (const [key, value] of Object.entries(standardVars)) {
      const pattern = new RegExp(`\\{\\{\\s*${key}\\s*\\}\\}`, 'gi');
      if (pattern.test(processed) && value !== undefined) {
        processed = processed.replace(pattern, String(value));
        usedVariables.push(key);
      }
    }

    // Replace array variables
    if (variables.primaryGoals && variables.primaryGoals.length > 0) {
      const pattern = /\{\{\s*primaryGoals\s*\}\}/gi;
      if (pattern.test(processed)) {
        processed = processed.replace(pattern, variables.primaryGoals.join(', '));
        usedVariables.push('primaryGoals');
      }
    }

    if (variables.challenges && variables.challenges.length > 0) {
      const pattern = /\{\{\s*challenges\s*\}\}/gi;
      if (pattern.test(processed)) {
        processed = processed.replace(pattern, variables.challenges.join(', '));
        usedVariables.push('challenges');
      }
    }

    // Replace previous responses
    if (variables.previousResponses && variables.previousResponses.length > 0) {
      const pattern = /\{\{\s*previousResponses\s*\}\}/gi;
      if (pattern.test(processed)) {
        const formattedResponses = variables.previousResponses
          .map(r => `Q: ${r.question}\nA: ${r.answer}`)
          .join('\n\n');
        processed = processed.replace(pattern, formattedResponses);
        usedVariables.push('previousResponses');
      }
    }

    // Replace custom variables
    if (variables.customVariables) {
      for (const [key, value] of Object.entries(variables.customVariables)) {
        const pattern = new RegExp(`\\{\\{\\s*${key}\\s*\\}\\}`, 'gi');
        if (pattern.test(processed) && value !== undefined) {
          processed = processed.replace(pattern, String(value));
          usedVariables.push(key);
        }
      }
    }

    return processed;
  }

  /**
   * Process conditional sections
   */
  private processConditions(
    template: string,
    conditions: any,
    variables: PromptVariables
  ): { content: string; conditionsApplied: number } {
    let processed = template;
    let conditionsApplied = 0;

    // Handle conditional blocks in the template
    const conditionalPattern = /\{\{#if\s+(.+?)\}\}([\s\S]*?)\{\{\/if\}\}/g;
    
    processed = processed.replace(conditionalPattern, (match, condition, content) => {
      if (this.evaluateCondition(condition, variables)) {
        conditionsApplied++;
        return content;
      }
      return '';
    });

    // Handle inline conditions
    const inlinePattern = /\{\{\s*(.+?)\s*\?\s*(.+?)\s*:\s*(.+?)\s*\}\}/g;
    
    processed = processed.replace(inlinePattern, (match, condition, trueValue, falseValue) => {
      conditionsApplied++;
      return this.evaluateCondition(condition, variables) ? trueValue : falseValue;
    });

    return { content: processed, conditionsApplied };
  }

  /**
   * Evaluate a condition
   */
  private evaluateCondition(condition: string, variables: PromptVariables): boolean {
    try {
      // Parse simple conditions like "industry == 'technology'"
      const equalityMatch = condition.match(/(\w+)\s*==\s*['"](.+?)['"]/);
      if (equalityMatch) {
        const [, field, value] = equalityMatch;
        return (variables as any)[field] === value;
      }

      // Parse comparison conditions like "techComfortLevel > 5"
      const comparisonMatch = condition.match(/(\w+)\s*([><=]+)\s*(\d+)/);
      if (comparisonMatch) {
        const [, field, operator, value] = comparisonMatch;
        const fieldValue = (variables as any)[field];
        const numValue = parseInt(value);
        
        switch (operator) {
          case '>': return fieldValue > numValue;
          case '<': return fieldValue < numValue;
          case '>=': return fieldValue >= numValue;
          case '<=': return fieldValue <= numValue;
          case '==': return fieldValue == numValue;
          default: return false;
        }
      }

      // Parse existence conditions like "industry"
      if (/^\w+$/.test(condition)) {
        const value = (variables as any)[condition];
        return value !== undefined && value !== null && value !== '';
      }

      return false;
    } catch (error) {
      console.error('Error evaluating condition:', condition, error);
      return false;
    }
  }

  /**
   * Clean up the processed prompt
   */
  private cleanPrompt(prompt: string): string {
    return prompt
      // Remove unfilled variables
      .replace(/\{\{[^}]+\}\}/g, '')
      // Remove extra whitespace
      .replace(/\n{3,}/g, '\n\n')
      .replace(/[ \t]+/g, ' ')
      // Trim
      .trim();
  }

  /**
   * Get template for A/B testing
   */
  async getTestTemplate(
    category: string,
    testGroup?: string
  ): Promise<AIPromptTemplate | null> {
    const where: any = {
      category,
      isActive: true,
    };

    if (testGroup) {
      where.testGroup = testGroup;
    }

    const templates = await this.prisma.aIPromptTemplate.findMany({
      where,
    });

    if (templates.length === 0) {
      return null;
    }

    // If no specific test group, randomly select one
    if (!testGroup && templates.length > 1) {
      const randomIndex = Math.floor(Math.random() * templates.length);
      return templates[randomIndex];
    }

    return templates[0];
  }

  /**
   * Update template performance metrics
   */
  async updateTemplatePerformance(
    templateId: string,
    metrics: {
      usageCount?: number;
      successRate?: number;
      averageResponseTime?: number;
      userSatisfaction?: number;
    }
  ): Promise<void> {
    const template = await this.prisma.aIPromptTemplate.findUnique({
      where: { id: templateId },
    });

    if (!template) {
      return;
    }

    const currentPerformance = (template.performance as any) || {};
    
    const updatedPerformance = {
      usageCount: (currentPerformance.usageCount || 0) + (metrics.usageCount || 1),
      successRate: metrics.successRate !== undefined 
        ? ((currentPerformance.successRate || 0) + metrics.successRate) / 2
        : currentPerformance.successRate,
      averageResponseTime: metrics.averageResponseTime !== undefined
        ? ((currentPerformance.averageResponseTime || 0) + metrics.averageResponseTime) / 2
        : currentPerformance.averageResponseTime,
      userSatisfaction: metrics.userSatisfaction !== undefined
        ? ((currentPerformance.userSatisfaction || 0) + metrics.userSatisfaction) / 2
        : currentPerformance.userSatisfaction,
      lastUpdated: new Date().toISOString(),
    };

    await this.prisma.aIPromptTemplate.update({
      where: { id: templateId },
      data: {
        performance: updatedPerformance,
      },
    });

    // Clear cache
    this.templateCache.delete(templateId);
  }

  /**
   * List all active templates
   */
  async listTemplates(category?: string): Promise<AIPromptTemplate[]> {
    const where: any = { isActive: true };
    
    if (category) {
      where.category = category;
    }

    return await this.prisma.aIPromptTemplate.findMany({
      where,
      orderBy: { createdAt: 'desc' },
    });
  }

  /**
   * Deactivate a template
   */
  async deactivateTemplate(templateId: string): Promise<void> {
    await this.prisma.aIPromptTemplate.update({
      where: { id: templateId },
      data: { isActive: false },
    });

    // Clear cache
    this.templateCache.delete(templateId);
  }

  /**
   * Clear template cache
   */
  clearCache(): void {
    this.templateCache.clear();
    this.lastCacheUpdate = 0;
  }
}

// Predefined template categories
export const TEMPLATE_CATEGORIES = {
  QUESTION_GENERATION: 'question_generation',
  RESPONSE_ANALYSIS: 'response_analysis',
  FOLLOW_UP: 'follow_up',
  SUMMARY: 'summary',
  RECOMMENDATION: 'recommendation',
  VALIDATION: 'validation',
} as const;

// Default templates for initialization
export const DEFAULT_TEMPLATES: PromptTemplateConfig[] = [
  {
    name: 'initial_profile_questions',
    category: TEMPLATE_CATEGORIES.QUESTION_GENERATION,
    template: `You are an expert business consultant helping to understand a user's needs for creating a strategic playbook.

User Profile:
- Industry: {{industry}}
- Role: {{role}}
- Organization Size: {{organizationSize}}
- Tech Comfort Level: {{techComfortLevel}}/10
- Risk Tolerance: {{riskTolerance}}/10

{{#if primaryGoals}}
Primary Goals: {{primaryGoals}}
{{/if}}

{{#if challenges}}
Key Challenges: {{challenges}}
{{/if}}

Generate 3-5 insightful questions to better understand their specific needs and context. Questions should be:
1. Relevant to their industry and role
2. Appropriately technical based on their comfort level
3. Focused on actionable insights
4. Clear and concise

Format as JSON array with structure:
[{
  "text": "question text",
  "type": "TEXT|SINGLE_CHOICE|SCALE",
  "options": ["option1", "option2"] // if applicable
}]`,
    variables: ['industry', 'role', 'organizationSize', 'techComfortLevel', 'riskTolerance', 'primaryGoals', 'challenges'],
    version: '1.0.0',
  },
  {
    name: 'follow_up_question',
    category: TEMPLATE_CATEGORIES.FOLLOW_UP,
    template: `Based on the user's previous response, generate an appropriate follow-up question.

Context:
{{#if industry}}Industry: {{industry}}{{/if}}
{{#if role}}Role: {{role}}{{/if}}

Previous Question: {{currentQuestion}}

Previous Responses:
{{previousResponses}}

Generate a follow-up question that:
1. Builds on their previous answer
2. Digs deeper into important details
3. Remains relevant to creating their playbook
4. Is concise and clear

Provide the question in JSON format:
{
  "text": "question text",
  "type": "TEXT|SINGLE_CHOICE|SCALE",
  "rationale": "brief explanation of why this question"
}`,
    variables: ['industry', 'role', 'currentQuestion', 'previousResponses'],
    version: '1.0.0',
  },
  {
    name: 'response_analysis',
    category: TEMPLATE_CATEGORIES.RESPONSE_ANALYSIS,
    template: `Analyze the user's response and extract key insights.

User Response: {{currentResponse}}
Question Asked: {{currentQuestion}}

{{#if previousResponses}}
Context from Previous Responses:
{{previousResponses}}
{{/if}}

Provide analysis in JSON format:
{
  "keyInsights": ["insight1", "insight2"],
  "sentiment": "positive|neutral|negative",
  "confidence": 0.0-1.0,
  "suggestedFollowUp": "optional follow-up topic",
  "tags": ["relevant", "tags"]
}`,
    variables: ['currentResponse', 'currentQuestion', 'previousResponses'],
    version: '1.0.0',
  },
];