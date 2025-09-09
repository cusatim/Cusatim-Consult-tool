/**
 * GraphQL Resolvers for AI Questionnaire Features
 * Phase 1A Implementation with Claude Integration
 */

import { GraphQLError } from 'graphql';
import { prisma } from '../../lib/prisma';
import { claudeService } from '../../lib/ai/services/claude.service';
import { promptTemplateService } from '../../lib/ai/templates/prompt-template.service';
import { questionRoutingService } from '../../lib/ai/services/question-routing.service';
import { sessionContextService } from '../../lib/ai/context/session-context.service';
import type { 
  UserProfile, 
  QuestionnaireSession,
  Question,
  QuestionResponse,
  AIPromptTemplate 
} from '@prisma/client';

// Type definitions for resolver context
interface Context {
  user?: {
    id: string;
    email: string;
    name?: string;
  };
  prisma: typeof prisma;
}

// Input types
interface CreateUserProfileInput {
  industry?: string;
  role?: string;
  organizationSize?: string;
  techComfortLevel?: number;
  riskTolerance?: number;
  primaryGoals?: string[];
  challenges?: string[];
  preferences?: any;
}

interface StartQuestionnaireInput {
  userProfileId?: string;
  category?: string;
  metadata?: any;
}

interface SubmitResponseInput {
  sessionId: string;
  questionId: string;
  response: any;
  metadata?: any;
}

interface GenerateQuestionInput {
  sessionId: string;
  category?: string;
  specificTopic?: string;
  questionType?: string;
}

interface CreatePromptTemplateInput {
  name: string;
  category: string;
  template: string;
  variables: string[];
  conditions?: any;
  version: string;
  testGroup?: string;
}

/**
 * Helper function to ensure user is authenticated
 */
function ensureAuthenticated(context: Context): string {
  if (!context.user?.id) {
    throw new GraphQLError('Not authenticated', {
      extensions: { code: 'UNAUTHENTICATED' },
    });
  }
  return context.user.id;
}

/**
 * Query Resolvers
 */
export const aiQueryResolvers = {
  // User Profile Queries
  getUserProfile: async (_: any, { userId }: { userId: string }, context: Context) => {
    ensureAuthenticated(context);
    
    const profile = await prisma.userProfile.findUnique({
      where: { userId },
      include: { user: true },
    });

    if (!profile) {
      return null;
    }

    // Check if user has permission to view this profile
    if (profile.userId !== context.user!.id) {
      // In production, add more sophisticated permission checks
      throw new GraphQLError('Not authorized to view this profile', {
        extensions: { code: 'FORBIDDEN' },
      });
    }

    return profile;
  },

  getCurrentUserProfile: async (_: any, __: any, context: Context) => {
    const userId = ensureAuthenticated(context);
    
    return await prisma.userProfile.findUnique({
      where: { userId },
      include: { user: true },
    });
  },

  // Questionnaire Session Queries
  getQuestionnaireSession: async (_: any, { sessionId }: { sessionId: string }, context: Context) => {
    const userId = ensureAuthenticated(context);
    
    const session = await prisma.questionnaireSession.findUnique({
      where: { id: sessionId },
      include: {
        userProfile: {
          include: { user: true },
        },
        document: true,
        responses: {
          include: { question: true },
          orderBy: { createdAt: 'asc' },
        },
      },
    });

    if (!session) {
      throw new GraphQLError('Session not found', {
        extensions: { code: 'NOT_FOUND' },
      });
    }

    // Verify user has access
    if (session.userProfile.userId !== userId) {
      throw new GraphQLError('Not authorized to access this session', {
        extensions: { code: 'FORBIDDEN' },
      });
    }

    return session;
  },

  getActiveQuestionnaireSessions: async (_: any, __: any, context: Context) => {
    const userId = ensureAuthenticated(context);
    
    const userProfile = await prisma.userProfile.findUnique({
      where: { userId },
    });

    if (!userProfile) {
      return [];
    }

    return await prisma.questionnaireSession.findMany({
      where: {
        userProfileId: userProfile.id,
        status: { in: ['IN_PROGRESS', 'PAUSED'] },
      },
      include: {
        userProfile: true,
        document: true,
        responses: {
          include: { question: true },
        },
      },
      orderBy: { updatedAt: 'desc' },
    });
  },

  getSessionResponses: async (_: any, { sessionId }: { sessionId: string }, context: Context) => {
    const userId = ensureAuthenticated(context);
    
    // Verify session belongs to user
    const session = await prisma.questionnaireSession.findUnique({
      where: { id: sessionId },
      include: { userProfile: true },
    });

    if (!session || session.userProfile.userId !== userId) {
      throw new GraphQLError('Not authorized', {
        extensions: { code: 'FORBIDDEN' },
      });
    }

    return await prisma.questionResponse.findMany({
      where: { sessionId },
      include: {
        question: true,
        session: true,
      },
      orderBy: { createdAt: 'asc' },
    });
  },

  // Question Queries
  getQuestion: async (_: any, { id }: { id: string }, context: Context) => {
    ensureAuthenticated(context);
    
    return await prisma.question.findUnique({
      where: { id },
    });
  },

  getQuestions: async (_: any, { category, active }: { category?: string; active?: boolean }, context: Context) => {
    ensureAuthenticated(context);
    
    const where: any = {};
    if (category) where.category = category;
    if (active !== undefined) where.active = active;

    return await prisma.question.findMany({
      where,
      orderBy: [
        { order: 'asc' },
        { createdAt: 'asc' },
      ],
    });
  },

  getNextQuestion: async (_: any, { sessionId }: { sessionId: string }, context: Context) => {
    const userId = ensureAuthenticated(context);
    
    // Verify session belongs to user
    const session = await prisma.questionnaireSession.findUnique({
      where: { id: sessionId },
      include: { userProfile: true },
    });

    if (!session || session.userProfile.userId !== userId) {
      throw new GraphQLError('Not authorized', {
        extensions: { code: 'FORBIDDEN' },
      });
    }

    return await questionRoutingService.getNextQuestion(sessionId);
  },

  // Template Queries
  getPromptTemplate: async (_: any, { id }: { id: string }, context: Context) => {
    ensureAuthenticated(context);
    
    return await prisma.aIPromptTemplate.findUnique({
      where: { id },
    });
  },

  getPromptTemplates: async (_: any, { category, isActive }: { category?: string; isActive?: boolean }, context: Context) => {
    ensureAuthenticated(context);
    
    const where: any = {};
    if (category) where.category = category;
    if (isActive !== undefined) where.isActive = isActive;

    return await prisma.aIPromptTemplate.findMany({
      where,
      orderBy: { createdAt: 'desc' },
    });
  },

  // Context Queries
  getSessionContext: async (_: any, { sessionId }: { sessionId: string }, context: Context) => {
    const userId = ensureAuthenticated(context);
    
    // Verify session belongs to user
    const session = await prisma.questionnaireSession.findUnique({
      where: { id: sessionId },
      include: { userProfile: true },
    });

    if (!session || session.userProfile.userId !== userId) {
      throw new GraphQLError('Not authorized', {
        extensions: { code: 'FORBIDDEN' },
      });
    }

    const sessionContext = await sessionContextService.getSessionContext(sessionId);
    return sessionContext;
  },

  getContextSummary: async (_: any, { sessionId }: { sessionId: string }, context: Context) => {
    const userId = ensureAuthenticated(context);
    
    // Verify session belongs to user
    const session = await prisma.questionnaireSession.findUnique({
      where: { id: sessionId },
      include: { userProfile: true },
    });

    if (!session || session.userProfile.userId !== userId) {
      throw new GraphQLError('Not authorized', {
        extensions: { code: 'FORBIDDEN' },
      });
    }

    return await sessionContextService.generateContextSummary(sessionId);
  },

  // Analytics Queries
  getAIInteractions: async (_: any, { sessionId }: { sessionId: string }, context: Context) => {
    const userId = ensureAuthenticated(context);
    
    // Verify session belongs to user
    const session = await prisma.questionnaireSession.findUnique({
      where: { id: sessionId },
      include: { userProfile: true },
    });

    if (!session || session.userProfile.userId !== userId) {
      throw new GraphQLError('Not authorized', {
        extensions: { code: 'FORBIDDEN' },
      });
    }

    return await prisma.aIInteraction.findMany({
      where: { sessionId },
      include: {
        session: true,
        template: true,
      },
      orderBy: { createdAt: 'desc' },
    });
  },

  getTemplatePerformance: async (_: any, { templateId }: { templateId: string }, context: Context) => {
    ensureAuthenticated(context);
    
    const template = await prisma.aIPromptTemplate.findUnique({
      where: { id: templateId },
    });

    return template?.performance || {};
  },
};

/**
 * Mutation Resolvers
 */
export const aiMutationResolvers = {
  // User Profile Mutations
  createUserProfile: async (_: any, { input }: { input: CreateUserProfileInput }, context: Context) => {
    const userId = ensureAuthenticated(context);
    
    // Check if profile already exists
    const existingProfile = await prisma.userProfile.findUnique({
      where: { userId },
    });

    if (existingProfile) {
      throw new GraphQLError('User profile already exists', {
        extensions: { code: 'ALREADY_EXISTS' },
      });
    }

    return await prisma.userProfile.create({
      data: {
        userId,
        ...input,
      },
      include: { user: true },
    });
  },

  updateUserProfile: async (_: any, { input }: { input: CreateUserProfileInput }, context: Context) => {
    const userId = ensureAuthenticated(context);
    
    return await prisma.userProfile.upsert({
      where: { userId },
      update: input,
      create: {
        userId,
        ...input,
      },
      include: { user: true },
    });
  },

  // Questionnaire Session Mutations
  startQuestionnaire: async (_: any, { input }: { input: StartQuestionnaireInput }, context: Context) => {
    const userId = ensureAuthenticated(context);
    
    // Get or create user profile
    let userProfile = await prisma.userProfile.findUnique({
      where: { userId },
    });

    if (!userProfile) {
      userProfile = await prisma.userProfile.create({
        data: { userId },
      });
    }

    // Create new session
    const session = await prisma.questionnaireSession.create({
      data: {
        userProfileId: userProfile.id,
        status: 'IN_PROGRESS',
        currentQuestionIndex: 0,
        completionRate: 0,
        aiContext: {
          category: input.category,
          metadata: input.metadata,
          themes: [],
          entities: {},
        },
        sessionMetadata: input.metadata,
      },
      include: {
        userProfile: true,
      },
    });

    // Initialize session context
    await sessionContextService.getSessionContext(session.id);

    return session;
  },

  pauseQuestionnaire: async (_: any, { sessionId }: { sessionId: string }, context: Context) => {
    const userId = ensureAuthenticated(context);
    
    // Verify ownership
    const session = await prisma.questionnaireSession.findUnique({
      where: { id: sessionId },
      include: { userProfile: true },
    });

    if (!session || session.userProfile.userId !== userId) {
      throw new GraphQLError('Not authorized', {
        extensions: { code: 'FORBIDDEN' },
      });
    }

    return await prisma.questionnaireSession.update({
      where: { id: sessionId },
      data: {
        status: 'PAUSED',
        updatedAt: new Date(),
      },
      include: {
        userProfile: true,
        responses: true,
      },
    });
  },

  resumeQuestionnaire: async (_: any, { sessionId }: { sessionId: string }, context: Context) => {
    const userId = ensureAuthenticated(context);
    
    // Verify ownership
    const session = await prisma.questionnaireSession.findUnique({
      where: { id: sessionId },
      include: { userProfile: true },
    });

    if (!session || session.userProfile.userId !== userId) {
      throw new GraphQLError('Not authorized', {
        extensions: { code: 'FORBIDDEN' },
      });
    }

    return await prisma.questionnaireSession.update({
      where: { id: sessionId },
      data: {
        status: 'IN_PROGRESS',
        updatedAt: new Date(),
      },
      include: {
        userProfile: true,
        responses: true,
      },
    });
  },

  completeQuestionnaire: async (_: any, { sessionId }: { sessionId: string }, context: Context) => {
    const userId = ensureAuthenticated(context);
    
    // Verify ownership
    const session = await prisma.questionnaireSession.findUnique({
      where: { id: sessionId },
      include: { userProfile: true },
    });

    if (!session || session.userProfile.userId !== userId) {
      throw new GraphQLError('Not authorized', {
        extensions: { code: 'FORBIDDEN' },
      });
    }

    return await prisma.questionnaireSession.update({
      where: { id: sessionId },
      data: {
        status: 'COMPLETED',
        completionRate: 100,
        completedAt: new Date(),
      },
      include: {
        userProfile: true,
        responses: true,
      },
    });
  },

  // Response Mutations
  submitResponse: async (_: any, { input }: { input: SubmitResponseInput }, context: Context) => {
    const userId = ensureAuthenticated(context);
    
    // Verify session ownership
    const session = await prisma.questionnaireSession.findUnique({
      where: { id: input.sessionId },
      include: { userProfile: true },
    });

    if (!session || session.userProfile.userId !== userId) {
      throw new GraphQLError('Not authorized', {
        extensions: { code: 'FORBIDDEN' },
      });
    }

    return await questionRoutingService.submitResponse(
      input.sessionId,
      input.questionId,
      input.response,
      input.metadata
    );
  },

  updateResponse: async (_: any, { responseId, response }: { responseId: string; response: any }, context: Context) => {
    const userId = ensureAuthenticated(context);
    
    // Verify response ownership
    const existingResponse = await prisma.questionResponse.findUnique({
      where: { id: responseId },
      include: {
        session: {
          include: { userProfile: true },
        },
      },
    });

    if (!existingResponse || existingResponse.session.userProfile.userId !== userId) {
      throw new GraphQLError('Not authorized', {
        extensions: { code: 'FORBIDDEN' },
      });
    }

    return await prisma.questionResponse.update({
      where: { id: responseId },
      data: {
        response,
        updatedAt: new Date(),
      },
      include: {
        question: true,
        session: true,
      },
    });
  },

  // Question Mutations
  generateDynamicQuestion: async (_: any, { input }: { input: GenerateQuestionInput }, context: Context) => {
    const userId = ensureAuthenticated(context);
    
    // Verify session ownership
    const session = await prisma.questionnaireSession.findUnique({
      where: { id: input.sessionId },
      include: { userProfile: true },
    });

    if (!session || session.userProfile.userId !== userId) {
      throw new GraphQLError('Not authorized', {
        extensions: { code: 'FORBIDDEN' },
      });
    }

    // Get session context
    const sessionContext = await sessionContextService.getSessionContext(input.sessionId);

    // Generate question using Claude
    const generatedQuestion = await claudeService.generateQuestion(
      sessionContext,
      input.category,
      input.questionType
    );

    // Save to database
    const question = await prisma.question.create({
      data: {
        text: generatedQuestion.question,
        type: input.questionType as any || 'TEXT',
        category: input.category,
        aiPrompt: `Generated for session ${input.sessionId}`,
        metadata: generatedQuestion.metadata,
        active: true,
      },
    });

    // Log AI interaction
    await prisma.aIInteraction.create({
      data: {
        sessionId: input.sessionId,
        prompt: JSON.stringify({ input, context: sessionContext }),
        response: generatedQuestion.question,
        model: 'claude-3-5-sonnet',
        metadata: generatedQuestion.metadata,
      },
    });

    return question;
  },

  skipQuestion: async (_: any, { sessionId, questionId }: { sessionId: string; questionId: string }, context: Context) => {
    const userId = ensureAuthenticated(context);
    
    // Verify session ownership
    const session = await prisma.questionnaireSession.findUnique({
      where: { id: sessionId },
      include: { userProfile: true },
    });

    if (!session || session.userProfile.userId !== userId) {
      throw new GraphQLError('Not authorized', {
        extensions: { code: 'FORBIDDEN' },
      });
    }

    return await questionRoutingService.skipQuestion(sessionId, questionId);
  },

  // Template Mutations
  createPromptTemplate: async (_: any, { input }: { input: CreatePromptTemplateInput }, context: Context) => {
    const userId = ensureAuthenticated(context);
    
    // Check if user is admin (simplified check - enhance in production)
    const user = await prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user) {
      throw new GraphQLError('User not found', {
        extensions: { code: 'NOT_FOUND' },
      });
    }

    // Create template
    return await promptTemplateService.createTemplate(input);
  },

  updatePromptTemplate: async (_: any, { id, input }: { id: string; input: CreatePromptTemplateInput }, context: Context) => {
    const userId = ensureAuthenticated(context);
    
    // Check if user is admin (simplified check - enhance in production)
    const user = await prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user) {
      throw new GraphQLError('User not found', {
        extensions: { code: 'NOT_FOUND' },
      });
    }

    return await prisma.aIPromptTemplate.update({
      where: { id },
      data: {
        ...input,
        updatedAt: new Date(),
      },
    });
  },

  deactivatePromptTemplate: async (_: any, { id }: { id: string }, context: Context) => {
    const userId = ensureAuthenticated(context);
    
    // Check if user is admin (simplified check - enhance in production)
    const user = await prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user) {
      throw new GraphQLError('User not found', {
        extensions: { code: 'NOT_FOUND' },
      });
    }

    return await prisma.aIPromptTemplate.update({
      where: { id },
      data: {
        isActive: false,
        updatedAt: new Date(),
      },
    });
  },

  // Context Mutations
  clearSessionContext: async (_: any, { sessionId }: { sessionId: string }, context: Context) => {
    const userId = ensureAuthenticated(context);
    
    // Verify session ownership
    const session = await prisma.questionnaireSession.findUnique({
      where: { id: sessionId },
      include: { userProfile: true },
    });

    if (!session || session.userProfile.userId !== userId) {
      throw new GraphQLError('Not authorized', {
        extensions: { code: 'FORBIDDEN' },
      });
    }

    // Clear context cache
    sessionContextService.clearSessionCache(sessionId);

    // Reset AI context in database
    await prisma.questionnaireSession.update({
      where: { id: sessionId },
      data: {
        aiContext: {
          themes: [],
          entities: {},
          metadata: {},
        },
      },
    });

    return true;
  },

  exportSessionData: async (_: any, { sessionId }: { sessionId: string }, context: Context) => {
    const userId = ensureAuthenticated(context);
    
    // Verify session ownership
    const session = await prisma.questionnaireSession.findUnique({
      where: { id: sessionId },
      include: { userProfile: true },
    });

    if (!session || session.userProfile.userId !== userId) {
      throw new GraphQLError('Not authorized', {
        extensions: { code: 'FORBIDDEN' },
      });
    }

    return await sessionContextService.exportSessionData(sessionId);
  },
};

/**
 * Subscription Resolvers (for future real-time features)
 */
export const aiSubscriptionResolvers = {
  questionGenerated: {
    subscribe: async (_: any, { sessionId }: { sessionId: string }, context: Context) => {
      // Implement WebSocket subscription logic
      throw new GraphQLError('Subscriptions not yet implemented', {
        extensions: { code: 'NOT_IMPLEMENTED' },
      });
    },
  },

  responseSubmitted: {
    subscribe: async (_: any, { sessionId }: { sessionId: string }, context: Context) => {
      // Implement WebSocket subscription logic
      throw new GraphQLError('Subscriptions not yet implemented', {
        extensions: { code: 'NOT_IMPLEMENTED' },
      });
    },
  },

  sessionUpdated: {
    subscribe: async (_: any, { sessionId }: { sessionId: string }, context: Context) => {
      // Implement WebSocket subscription logic
      throw new GraphQLError('Subscriptions not yet implemented', {
        extensions: { code: 'NOT_IMPLEMENTED' },
      });
    },
  },
};