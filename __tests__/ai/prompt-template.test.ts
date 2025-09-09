/**
 * Tests for Prompt Template Service
 */

import { PromptTemplateService } from '../../lib/ai/templates/prompt-template.service';
import { describe, it, expect, beforeEach, jest } from '@jest/globals';
import { prisma } from '../../lib/prisma';

// Mock Prisma
jest.mock('../../lib/prisma', () => ({
  prisma: {
    aIPromptTemplate: {
      findFirst: jest.fn(),
      findUnique: jest.fn(),
      findMany: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      upsert: jest.fn()
    }
  }
}));

describe('PromptTemplateService', () => {
  let service: PromptTemplateService;

  beforeEach(() => {
    service = new PromptTemplateService();
    jest.clearAllMocks();
  });

  describe('Template Compilation', () => {
    it('should compile template with simple variables', async () => {
      const mockTemplate = {
        id: 'template-1',
        name: 'test-template',
        template: 'Hello {{userName}}, welcome to {{appName}}!',
        variables: ['userName', 'appName'],
        conditions: null,
        version: '1.0.0',
        isActive: true
      };

      (prisma.aIPromptTemplate.findFirst as jest.Mock).mockResolvedValue(mockTemplate);

      const result = await service.compileTemplate('test-template', {
        userName: 'John',
        appName: 'Playbook Builder'
      });

      expect(result.prompt).toBe('Hello John, welcome to Playbook Builder!');
      expect(result.templateId).toBe('template-1');
    });

    it('should handle default values for missing variables', async () => {
      const mockTemplate = {
        id: 'template-2',
        name: 'default-template',
        template: 'Industry: {{industry|Technology}}, Role: {{role|Manager}}',
        variables: ['industry', 'role'],
        conditions: null,
        version: '1.0.0',
        isActive: true
      };

      (prisma.aIPromptTemplate.findFirst as jest.Mock).mockResolvedValue(mockTemplate);

      const result = await service.compileTemplate('default-template', {});

      expect(result.prompt).toBe('Industry: Technology, Role: Manager');
    });

    it('should handle array iteration', async () => {
      const mockTemplate = {
        id: 'template-3',
        name: 'array-template',
        template: 'Goals: {{#each goals}}{{@index}}. {{this}} {{/each}}',
        variables: ['goals'],
        conditions: null,
        version: '1.0.0',
        isActive: true
      };

      (prisma.aIPromptTemplate.findFirst as jest.Mock).mockResolvedValue(mockTemplate);

      const result = await service.compileTemplate('array-template', {
        goals: ['Increase revenue', 'Reduce costs', 'Improve efficiency']
      });

      expect(result.prompt).toBe('Goals: 0. Increase revenue 1. Reduce costs 2. Improve efficiency ');
    });

    it('should merge user profile variables', async () => {
      const mockTemplate = {
        id: 'template-4',
        name: 'profile-template',
        template: 'User: {{userRole}} in {{userIndustry}}, Tech Level: {{techComfort}}',
        variables: ['userRole', 'userIndustry', 'techComfort'],
        conditions: null,
        version: '1.0.0',
        isActive: true
      };

      const mockUserProfile = {
        userId: 'user-1',
        industry: 'Finance',
        role: 'CTO',
        techComfortLevel: 8,
        organizationSize: 'Large',
        riskTolerance: 6,
        primaryGoals: [],
        challenges: []
      };

      (prisma.aIPromptTemplate.findFirst as jest.Mock).mockResolvedValue(mockTemplate);

      const result = await service.compileTemplate(
        'profile-template',
        {},
        mockUserProfile as any
      );

      expect(result.prompt).toBe('User: CTO in Finance, Tech Level: 8');
    });
  });

  describe('Conditional Logic', () => {
    it('should apply include conditions', async () => {
      const mockTemplate = {
        id: 'template-5',
        name: 'conditional-template',
        template: 'Base content. {{IF:showExtra}}',
        variables: ['techLevel'],
        conditions: [
          {
            field: 'techLevel',
            operator: 'greaterThan',
            value: 5,
            action: 'include',
            content: 'Advanced features available.'
          }
        ],
        version: '1.0.0',
        isActive: true
      };

      (prisma.aIPromptTemplate.findFirst as jest.Mock).mockResolvedValue(mockTemplate);

      const result = await service.compileTemplate('conditional-template', {
        techLevel: 7
      });

      expect(result.prompt).toContain('Advanced features available.');
    });

    it('should apply exclude conditions', async () => {
      const mockTemplate = {
        id: 'template-6',
        name: 'exclude-template',
        template: 'Content. {{EXCLUDE:basic}}This is advanced{{/EXCLUDE:basic}}',
        variables: ['userLevel'],
        conditions: [
          {
            field: 'userLevel',
            operator: 'equals',
            value: 'basic',
            action: 'exclude'
          }
        ],
        version: '1.0.0',
        isActive: true
      };

      (prisma.aIPromptTemplate.findFirst as jest.Mock).mockResolvedValue(mockTemplate);

      const result = await service.compileTemplate('exclude-template', {
        userLevel: 'basic'
      });

      expect(result.prompt).toBe('Content. ');
    });

    it('should evaluate complex conditions', async () => {
      const mockTemplate = {
        id: 'template-7',
        name: 'complex-template',
        template: 'Base content.',
        variables: ['skills'],
        conditions: [
          {
            field: 'skills',
            operator: 'contains',
            value: 'javascript',
            action: 'include',
            content: ' You know JS!'
          }
        ],
        version: '1.0.0',
        isActive: true
      };

      (prisma.aIPromptTemplate.findFirst as jest.Mock).mockResolvedValue(mockTemplate);

      const result = await service.compileTemplate('complex-template', {
        skills: ['python', 'javascript', 'rust']
      });

      expect(result.prompt).toBe('Base content. You know JS!');
    });
  });

  describe('Template Management', () => {
    it('should create a new template', async () => {
      const templateData = {
        name: 'new-template',
        category: 'question',
        template: 'Template content {{var1}}',
        variables: ['var1'],
        version: '1.0.0'
      };

      const mockCreated = {
        id: 'created-1',
        ...templateData,
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date()
      };

      (prisma.aIPromptTemplate.create as jest.Mock).mockResolvedValue(mockCreated);

      const result = await service.createTemplate(templateData);

      expect(result).toBeDefined();
      expect(result.name).toBe('new-template');
      expect(prisma.aIPromptTemplate.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          name: 'new-template',
          category: 'question'
        })
      });
    });

    it('should update template performance metrics', async () => {
      const mockTemplate = {
        id: 'template-perf',
        performance: { successRate: 0.8, sampleSize: 10 }
      };

      (prisma.aIPromptTemplate.findUnique as jest.Mock).mockResolvedValue(mockTemplate);
      (prisma.aIPromptTemplate.update as jest.Mock).mockResolvedValue({
        ...mockTemplate,
        performance: { successRate: 0.85, sampleSize: 11 }
      });

      await service.updateTemplatePerformance('template-perf', {
        successRate: 0.9,
        avgResponseTime: 1500
      });

      expect(prisma.aIPromptTemplate.update).toHaveBeenCalledWith({
        where: { id: 'template-perf' },
        data: {
          performance: expect.objectContaining({
            successRate: 0.9,
            avgResponseTime: 1500,
            sampleSize: 11
          })
        }
      });
    });

    it('should get best performing template variant', async () => {
      const mockTemplates = [
        {
          id: 't1',
          category: 'question',
          performance: { successRate: 0.7, userSatisfaction: 0.8, conversionRate: 0.6 }
        },
        {
          id: 't2',
          category: 'question',
          performance: { successRate: 0.9, userSatisfaction: 0.85, conversionRate: 0.8 }
        },
        {
          id: 't3',
          category: 'question',
          performance: { successRate: 0.8, userSatisfaction: 0.7, conversionRate: 0.7 }
        }
      ];

      (prisma.aIPromptTemplate.findMany as jest.Mock).mockResolvedValue(mockTemplates);

      const best = await service.getBestPerformingVariant('question');

      expect(best).toBeDefined();
      expect(best?.id).toBe('t2'); // Should select the one with highest composite score
    });
  });

  describe('Caching', () => {
    it('should cache templates', async () => {
      const mockTemplate = {
        id: 'cached-1',
        name: 'cached-template',
        template: 'Cached content',
        variables: [],
        conditions: null,
        version: '1.0.0',
        isActive: true
      };

      (prisma.aIPromptTemplate.findFirst as jest.Mock).mockResolvedValue(mockTemplate);

      // First call - should hit database
      await service.getTemplate('cached-template');
      expect(prisma.aIPromptTemplate.findFirst).toHaveBeenCalledTimes(1);

      // Second call - should use cache
      await service.getTemplate('cached-template');
      expect(prisma.aIPromptTemplate.findFirst).toHaveBeenCalledTimes(1);
    });

    it('should clear cache', async () => {
      const mockTemplate = {
        id: 'clear-1',
        name: 'clear-template',
        template: 'Content',
        variables: [],
        conditions: null,
        version: '1.0.0',
        isActive: true
      };

      (prisma.aIPromptTemplate.findFirst as jest.Mock).mockResolvedValue(mockTemplate);

      await service.getTemplate('clear-template');
      service.clearCache();
      await service.getTemplate('clear-template');

      expect(prisma.aIPromptTemplate.findFirst).toHaveBeenCalledTimes(2);
    });
  });

  describe('A/B Testing', () => {
    it('should determine test group consistently for same user', async () => {
      const mockTemplate = {
        id: 'ab-test-1',
        name: 'ab-template',
        template: 'Test content',
        variables: [],
        conditions: null,
        version: '1.0.0',
        isActive: true,
        testGroup: 'variantA,variantB,variantC'
      };

      process.env.ENABLE_PROMPT_AB_TESTING = 'true';
      (prisma.aIPromptTemplate.findFirst as jest.Mock).mockResolvedValue(mockTemplate);

      const mockUserProfile = {
        userId: 'consistent-user-123',
        industry: 'Tech'
      };

      // Call multiple times with same user - should get same variant
      const result1 = await service.compileTemplate('ab-template', {}, mockUserProfile as any);
      const result2 = await service.compileTemplate('ab-template', {}, mockUserProfile as any);
      const result3 = await service.compileTemplate('ab-template', {}, mockUserProfile as any);

      expect(result1.metadata.testGroup).toBe(result2.metadata.testGroup);
      expect(result2.metadata.testGroup).toBe(result3.metadata.testGroup);
      expect(['variantA', 'variantB', 'variantC']).toContain(result1.metadata.testGroup);

      process.env.ENABLE_PROMPT_AB_TESTING = 'false';
    });
  });
});