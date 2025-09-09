/**
 * Prompt Template Management Service
 * Handles dynamic prompt generation with variable substitution,
 * conditional logic, and A/B testing capabilities
 */

import { prisma } from '../../prisma';
import { getPromptTemplate } from './system-prompts';
import type { 
  AIPromptTemplate, 
  UserProfile,
  QuestionnaireSession 
} from '@prisma/client';

export interface TemplateVariables {
  [key: string]: string | number | boolean | string[] | Record<string, any>;
}

export interface TemplateCondition {
  field: string;
  operator: 'equals' | 'notEquals' | 'contains' | 'greaterThan' | 'lessThan' | 'in' | 'notIn';
  value: any;
  action: 'include' | 'exclude' | 'replace';
  content?: string;
}

export interface CompiledPrompt {
  prompt: string;
  templateId: string;
  templateVersion: string;
  variables: TemplateVariables;
  metadata: {
    compiledAt: Date;
    testGroup?: string;
    conditions: string[];
  };
}

export class PromptTemplateService {
  private cache: Map<string, { template: AIPromptTemplate; cachedAt: Date }> = new Map();
  private cacheTTL: number = parseInt(process.env.PROMPT_CACHE_TTL_SECONDS || '3600') * 1000;

  /**
   * Get a prompt template by name or ID
   */
  async getTemplate(nameOrId: string, useCache = true): Promise<AIPromptTemplate | null> {
    // Check cache first
    if (useCache) {
      const cached = this.cache.get(nameOrId);
      if (cached && Date.now() - cached.cachedAt.getTime() < this.cacheTTL) {
        return cached.template;
      }
    }

    // Try to fetch from database first
    try {
      const template = await prisma.aIPromptTemplate.findFirst({
        where: {
          OR: [
            { id: nameOrId },
            { name: nameOrId }
          ],
          isActive: true
        }
      });

      if (template) {
        // Update cache
        this.cache.set(nameOrId, {
          template,
          cachedAt: new Date()
        });
        return template;
      }
    } catch (error) {
      console.warn('Database template fetch failed, falling back to static templates:', error.message);
    }

    // Fallback to static templates
    const staticTemplate = this.getStaticTemplate(nameOrId);
    if (staticTemplate) {
      // Cache the static template too
      this.cache.set(nameOrId, {
        template: staticTemplate,
        cachedAt: new Date()
      });
      return staticTemplate;
    }

    return null;
  }

  /**
   * Compile a prompt template with variables and conditions
   */
  async compileTemplate(
    templateNameOrId: string,
    variables: TemplateVariables,
    userProfile?: UserProfile,
    session?: QuestionnaireSession
  ): Promise<CompiledPrompt> {
    const template = await this.getTemplate(templateNameOrId);
    
    if (!template) {
      throw new Error(`Template not found: ${templateNameOrId}`);
    }

    // Merge all variables
    const allVariables = this.mergeVariables(variables, userProfile, session);

    // Apply conditional logic
    let processedTemplate = template.template;
    const appliedConditions: string[] = [];

    if (template.conditions) {
      const conditions = template.conditions as TemplateCondition[];
      processedTemplate = this.applyConditions(
        processedTemplate, 
        conditions, 
        allVariables,
        appliedConditions
      );
    }

    // Perform variable substitution
    const compiledPrompt = this.substituteVariables(processedTemplate, allVariables);

    // Handle A/B testing if enabled
    const testGroup = await this.determineTestGroup(template, userProfile?.userId);

    return {
      prompt: compiledPrompt,
      templateId: template.id,
      templateVersion: template.version,
      variables: allVariables,
      metadata: {
        compiledAt: new Date(),
        testGroup,
        conditions: appliedConditions
      }
    };
  }

  /**
   * Merge variables from different sources
   */
  private mergeVariables(
    customVariables: TemplateVariables,
    userProfile?: UserProfile | null,
    session?: QuestionnaireSession | null
  ): TemplateVariables {
    const merged: TemplateVariables = { ...customVariables };

    // Add user profile variables
    if (userProfile) {
      merged.userIndustry = userProfile.industry || 'general';
      merged.userRole = userProfile.role || 'user';
      merged.orgSize = userProfile.organizationSize || 'unknown';
      merged.techComfort = userProfile.techComfortLevel || 5;
      merged.riskTolerance = userProfile.riskTolerance || 5;
      merged.primaryGoals = userProfile.primaryGoals || [];
      merged.challenges = userProfile.challenges || [];
      
      // Add preferences as nested object
      if (userProfile.preferences) {
        merged.preferences = userProfile.preferences as Record<string, any>;
      }
    }

    // Add session context variables
    if (session) {
      merged.sessionId = session.id;
      merged.sessionStatus = session.status;
      merged.completionRate = session.completionRate;
      merged.currentQuestionIndex = session.currentQuestionIndex;
      
      // Add session context
      if (session.aiContext) {
        merged.sessionContext = session.aiContext as Record<string, any>;
      }
    }

    // Add environment variables
    merged.timestamp = new Date().toISOString();
    merged.environment = process.env.NODE_ENV || 'development';

    return merged;
  }

  /**
   * Apply conditional logic to template
   */
  private applyConditions(
    template: string,
    conditions: TemplateCondition[],
    variables: TemplateVariables,
    appliedConditions: string[]
  ): string {
    let result = template;

    for (const condition of conditions) {
      const shouldApply = this.evaluateCondition(condition, variables);
      
      if (shouldApply) {
        appliedConditions.push(`${condition.field} ${condition.operator} ${condition.value}`);
        
        switch (condition.action) {
          case 'include':
            // Include conditional content
            if (condition.content) {
              const marker = `{{IF:${condition.field}}}`;
              result = result.replace(marker, condition.content);
            }
            break;
            
          case 'exclude':
            // Remove conditional content
            const excludePattern = new RegExp(
              `{{EXCLUDE:${condition.field}}}[\\s\\S]*?{{/EXCLUDE:${condition.field}}}`,
              'g'
            );
            result = result.replace(excludePattern, '');
            break;
            
          case 'replace':
            // Replace content based on condition
            if (condition.content) {
              const replacePattern = new RegExp(
                `{{REPLACE:${condition.field}}}[\\s\\S]*?{{/REPLACE:${condition.field}}}`,
                'g'
              );
              result = result.replace(replacePattern, condition.content);
            }
            break;
        }
      }
    }

    // Clean up any remaining conditional markers
    result = result.replace(/{{IF:[^}]+}}/g, '');
    result = result.replace(/{{EXCLUDE:[^}]+}}[\s\S]*?{{\/EXCLUDE:[^}]+}}/g, '');
    result = result.replace(/{{REPLACE:[^}]+}}[\s\S]*?{{\/REPLACE:[^}]+}}/g, '');

    return result;
  }

  /**
   * Evaluate a single condition
   */
  private evaluateCondition(condition: TemplateCondition, variables: TemplateVariables): boolean {
    const fieldValue = this.getNestedValue(variables, condition.field);
    
    switch (condition.operator) {
      case 'equals':
        return fieldValue === condition.value;
        
      case 'notEquals':
        return fieldValue !== condition.value;
        
      case 'contains':
        if (Array.isArray(fieldValue)) {
          return fieldValue.includes(condition.value);
        }
        if (typeof fieldValue === 'string') {
          return fieldValue.includes(condition.value);
        }
        return false;
        
      case 'greaterThan':
        return Number(fieldValue) > Number(condition.value);
        
      case 'lessThan':
        return Number(fieldValue) < Number(condition.value);
        
      case 'in':
        return Array.isArray(condition.value) && condition.value.includes(fieldValue);
        
      case 'notIn':
        return Array.isArray(condition.value) && !condition.value.includes(fieldValue);
        
      default:
        return false;
    }
  }

  /**
   * Get nested value from object using dot notation
   */
  private getNestedValue(obj: any, path: string): any {
    return path.split('.').reduce((current, key) => current?.[key], obj);
  }

  /**
   * Substitute variables in template
   */
  private substituteVariables(template: string, variables: TemplateVariables): string {
    let result = template;

    // Handle simple variables: {{variableName}}
    const simpleVarPattern = /{{([^}|]+)}}/g;
    result = result.replace(simpleVarPattern, (match, varName) => {
      const value = this.getNestedValue(variables, varName.trim());
      return this.formatValue(value);
    });

    // Handle variables with default values: {{variableName|defaultValue}}
    const defaultVarPattern = /{{([^}|]+)\|([^}]+)}}/g;
    result = result.replace(defaultVarPattern, (match, varName, defaultValue) => {
      const value = this.getNestedValue(variables, varName.trim());
      return value !== undefined && value !== null 
        ? this.formatValue(value) 
        : defaultValue.trim();
    });

    // Handle array iterations: {{#each arrayName}}...{{/each}}
    const eachPattern = /{{#each\s+([^}]+)}}([\s\S]*?){{\/each}}/g;
    result = result.replace(eachPattern, (match, arrayName, content) => {
      const array = this.getNestedValue(variables, arrayName.trim());
      if (!Array.isArray(array)) return '';
      
      return array.map((item, index) => {
        let itemContent = content;
        itemContent = itemContent.replace(/{{this}}/g, this.formatValue(item));
        itemContent = itemContent.replace(/{{@index}}/g, String(index));
        return itemContent;
      }).join('');
    });

    return result;
  }

  /**
   * Format value for template substitution
   */
  private formatValue(value: any): string {
    if (value === null || value === undefined) {
      return '';
    }
    
    if (Array.isArray(value)) {
      return value.join(', ');
    }
    
    if (typeof value === 'object') {
      return JSON.stringify(value, null, 2);
    }
    
    return String(value);
  }

  /**
   * Determine A/B test group for template
   */
  private async determineTestGroup(
    template: AIPromptTemplate,
    userId?: string
  ): Promise<string | undefined> {
    if (!process.env.ENABLE_PROMPT_AB_TESTING || 
        process.env.ENABLE_PROMPT_AB_TESTING !== 'true' ||
        !template.testGroup) {
      return undefined;
    }

    // Use consistent hashing based on user ID to ensure same user gets same variant
    if (userId) {
      const hash = this.hashString(userId + template.id);
      const groups = template.testGroup.split(',');
      const groupIndex = hash % groups.length;
      return groups[groupIndex].trim();
    }

    return template.testGroup.split(',')[0].trim();
  }

  /**
   * Simple hash function for consistent test group assignment
   */
  private hashString(str: string): number {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      const char = str.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash; // Convert to 32-bit integer
    }
    return Math.abs(hash);
  }

  /**
   * Create a new prompt template
   */
  async createTemplate(data: {
    name: string;
    category: string;
    template: string;
    variables: string[];
    conditions?: TemplateCondition[];
    version: string;
    testGroup?: string;
  }): Promise<AIPromptTemplate> {
    return await prisma.aIPromptTemplate.create({
      data: {
        name: data.name,
        category: data.category,
        template: data.template,
        variables: data.variables,
        conditions: data.conditions || null,
        version: data.version,
        testGroup: data.testGroup,
        isActive: true
      }
    });
  }

  /**
   * Update template performance metrics
   */
  async updateTemplatePerformance(
    templateId: string,
    metrics: {
      successRate?: number;
      avgResponseTime?: number;
      userSatisfaction?: number;
      conversionRate?: number;
    }
  ): Promise<void> {
    const template = await prisma.aIPromptTemplate.findUnique({
      where: { id: templateId }
    });

    if (!template) return;

    const currentPerformance = (template.performance as any) || {};
    const updatedPerformance = {
      ...currentPerformance,
      ...metrics,
      lastUpdated: new Date().toISOString(),
      sampleSize: (currentPerformance.sampleSize || 0) + 1
    };

    await prisma.aIPromptTemplate.update({
      where: { id: templateId },
      data: { performance: updatedPerformance }
    });

    // Clear cache for this template
    this.cache.delete(templateId);
    this.cache.delete(template.name);
  }

  /**
   * Get best performing template variant
   */
  async getBestPerformingVariant(category: string): Promise<AIPromptTemplate | null> {
    const templates = await prisma.aIPromptTemplate.findMany({
      where: {
        category,
        isActive: true
      }
    });

    if (templates.length === 0) return null;

    // Sort by performance metrics
    const sorted = templates.sort((a, b) => {
      const perfA = (a.performance as any) || {};
      const perfB = (b.performance as any) || {};
      
      // Composite score based on multiple metrics
      const scoreA = (perfA.successRate || 0) * 0.4 + 
                    (perfA.userSatisfaction || 0) * 0.3 + 
                    (perfA.conversionRate || 0) * 0.3;
      const scoreB = (perfB.successRate || 0) * 0.4 + 
                    (perfB.userSatisfaction || 0) * 0.3 + 
                    (perfB.conversionRate || 0) * 0.3;
      
      return scoreB - scoreA;
    });

    return sorted[0];
  }

  /**
   * Get static template as fallback when database is empty
   */
  private getStaticTemplate(nameOrId: string): AIPromptTemplate | null {
    const staticTemplate = getPromptTemplate(nameOrId);
    
    if (!staticTemplate) {
      return null;
    }

    // Convert static template format to database format
    return {
      id: staticTemplate.name,
      name: staticTemplate.name,
      category: staticTemplate.category,
      template: staticTemplate.template,
      variables: staticTemplate.variables,
      conditions: staticTemplate.conditions as any,
      version: staticTemplate.version,
      isActive: staticTemplate.isActive,
      testGroup: null,
      performance: null,
      createdAt: new Date(),
      updatedAt: new Date()
    } as AIPromptTemplate;
  }

  /**
   * Clear template cache
   */
  clearCache(): void {
    this.cache.clear();
  }
}

// Export singleton instance
export const promptTemplateService = new PromptTemplateService();