/**
 * Dynamic Question Generation Service
 * Implements intelligent question selection and generation based on 4 core tracks:
 * - Track A: Governance & Security
 * - Track B: Implementation & Use Cases  
 * - Track C: Ethics & Mission Alignment
 * - Track D: Change Management
 */

import { claudeService } from './claude.service';
import { adaptivePromptService } from './adaptive-prompt.service';
import { sessionContextService } from '../context/session-context.service';
import { prisma } from '../../prisma';
import type { UserProfile, QuestionnaireSession, Question } from '@prisma/client';
import type { SessionContext } from '../context/session-context.service';

export type QuestionTrack = 'governance' | 'implementation' | 'ethics' | 'change' | 'general';

export interface TrackQuestion {
  text: string;
  track: QuestionTrack;
  priority: number;
  followUpTriggers: string[];
  educationalContext: {
    whyItMatters: string;
    bestPractice: string;
    commonPitfall: string;
  };
}

export interface QuestionGenerationContext {
  track: QuestionTrack;
  depth: 'surface' | 'intermediate' | 'deep';
  previousResponses: Array<{ question: string; answer: any }>;
  identifiedConcerns: string[];
  stakeholderMap: Record<string, string[]>;
}

export interface GeneratedQuestion {
  question: Question;
  track: QuestionTrack;
  reasoning: string;
  educationalContent: EducationalContent;
  suggestedFollowUps: string[];
}

export interface EducationalContent {
  whyItMatters: string;
  stakeholderImpact: string;
  bestPractice: string;
  commonPitfalls: string;
  industrySpecific: string;
}

export class DynamicQuestionService {
  // Core question tracks
  private readonly tracks = {
    governance: {
      name: 'Governance & Security',
      triggerKeywords: ['risk', 'security', 'compliance', 'governance', 'control', 'audit', 'privacy'],
      questions: [
        'Which types of data need the highest protection in your AI systems?',
        'Who should have final say on AI tool adoption decisions?',
        'How quickly do you need to respond if something goes wrong?',
        'What are your non-negotiable security requirements?',
        'How will you audit AI decision-making processes?',
        'What level of transparency is required for your stakeholders?',
        'How will you handle data retention and deletion?',
        'What are your disaster recovery requirements?'
      ]
    },
    implementation: {
      name: 'Implementation & Use Cases',
      triggerKeywords: ['efficiency', 'automation', 'process', 'workflow', 'productivity', 'cost', 'time'],
      questions: [
        'What repetitive task takes the most time from your mission work?',
        'How comfortable is your team with current digital tools (1-10)?',
        'What\'s your budget range for AI tools this year?',
        'Which processes are most ready for automation?',
        'What metrics will define success for you?',
        'How integrated are your current systems?',
        'What\'s your timeline for implementation?',
        'Which department should pilot AI first?'
      ]
    },
    ethics: {
      name: 'Ethics & Mission Alignment',
      triggerKeywords: ['ethics', 'values', 'mission', 'fairness', 'bias', 'transparency', 'accountability'],
      questions: [
        'What ethical boundaries are absolute for your organization?',
        'How important is being able to explain AI decisions to stakeholders?',
        'What would make you immediately stop using an AI tool?',
        'How do you ensure AI aligns with your organizational values?',
        'What bias concerns are most relevant to your work?',
        'How will you maintain human oversight?',
        'What level of AI autonomy is acceptable?',
        'How will you address algorithmic fairness?'
      ]
    },
    change: {
      name: 'Change Management',
      triggerKeywords: ['adoption', 'training', 'culture', 'resistance', 'champion', 'rollout', 'communication'],
      questions: [
        'How have previous tech rollouts gone at your organization?',
        'Who are your AI champions vs skeptics?',
        'What training format works best for your team?',
        'How do you typically communicate major changes?',
        'What incentives drive adoption in your culture?',
        'How much change can your organization absorb at once?',
        'What are the biggest barriers to adoption you anticipate?',
        'How will you measure adoption success?'
      ]
    }
  };

  /**
   * Generate the next question based on context and track
   */
  async generateNextQuestion(
    session: QuestionnaireSession,
    userProfile: UserProfile
  ): Promise<GeneratedQuestion> {
    // Get session context
    const sessionContext = await sessionContextService.getSessionContext(session.id);
    
    // Determine which track to follow
    const track = await this.determineTrack(sessionContext, userProfile);
    
    // Determine question depth
    const depth = this.determineDepth(sessionContext);
    
    // Build generation context
    const generationContext: QuestionGenerationContext = {
      track,
      depth,
      previousResponses: sessionContext.responses.map(r => ({
        question: r.question,
        answer: r.answer
      })),
      identifiedConcerns: sessionContext.themes,
      stakeholderMap: this.buildStakeholderMap(userProfile, sessionContext)
    };
    
    // Generate or select question
    const question = await this.generateOrSelectQuestion(
      generationContext,
      userProfile,
      session
    );
    
    // Generate educational content
    const educationalContent = await this.generateEducationalContent(
      question,
      userProfile,
      sessionContext
    );
    
    // Identify suggested follow-ups
    const suggestedFollowUps = this.identifyFollowUps(question, track, sessionContext);
    
    return {
      question,
      track,
      reasoning: this.explainQuestionChoice(track, depth, sessionContext),
      educationalContent,
      suggestedFollowUps
    };
  }

  /**
   * Determine which track to follow based on context
   */
  private async determineTrack(
    context: SessionContext,
    userProfile: UserProfile
  ): Promise<QuestionTrack> {
    // Analyze recent responses for track triggers
    const recentResponses = context.responses.slice(-3);
    const responseText = recentResponses
      .map(r => `${r.question} ${JSON.stringify(r.answer)}`)
      .join(' ')
      .toLowerCase();
    
    // Count trigger keyword matches for each track
    const trackScores: Record<QuestionTrack, number> = {
      governance: 0,
      implementation: 0,
      ethics: 0,
      change: 0,
      general: 0
    };
    
    // Score each track based on keyword matches
    for (const [trackKey, trackData] of Object.entries(this.tracks)) {
      const track = trackKey as QuestionTrack;
      for (const keyword of trackData.triggerKeywords) {
        if (responseText.includes(keyword)) {
          trackScores[track] += 1;
        }
      }
    }
    
    // Consider user profile preferences
    if (userProfile.primaryGoals?.some(g => g.toLowerCase().includes('security'))) {
      trackScores.governance += 2;
    }
    if (userProfile.primaryGoals?.some(g => g.toLowerCase().includes('efficiency'))) {
      trackScores.implementation += 2;
    }
    if (userProfile.primaryGoals?.some(g => g.toLowerCase().includes('ethics'))) {
      trackScores.ethics += 2;
    }
    if (userProfile.challenges?.some(c => c.toLowerCase().includes('adoption'))) {
      trackScores.change += 2;
    }
    
    // Consider industry-specific needs
    if (userProfile.industry === 'non-profit') {
      trackScores.ethics += 1; // Non-profits prioritize mission alignment
    }
    if (userProfile.industry === 'healthcare') {
      trackScores.governance += 1; // Healthcare prioritizes compliance
    }
    
    // Find track with highest score
    let selectedTrack: QuestionTrack = 'general';
    let highestScore = 0;
    
    for (const [track, score] of Object.entries(trackScores)) {
      if (score > highestScore) {
        highestScore = score;
        selectedTrack = track as QuestionTrack;
      }
    }
    
    // Ensure variety - don't stay on same track too long
    const lastThreeQuestions = context.metadata.lastThreeTracks as QuestionTrack[] || [];
    if (lastThreeQuestions.length >= 3 && 
        lastThreeQuestions.every(t => t === selectedTrack)) {
      // Switch to a different track
      const alternativeTracks = Object.keys(trackScores)
        .filter(t => t !== selectedTrack && trackScores[t as QuestionTrack] > 0);
      
      if (alternativeTracks.length > 0) {
        selectedTrack = alternativeTracks[0] as QuestionTrack;
      }
    }
    
    return selectedTrack;
  }

  /**
   * Determine question depth based on progress
   */
  private determineDepth(context: SessionContext): 'surface' | 'intermediate' | 'deep' {
    const responseCount = context.responses.length;
    
    if (responseCount < 5) return 'surface';
    if (responseCount < 12) return 'intermediate';
    return 'deep';
  }

  /**
   * Build stakeholder map from context
   */
  private buildStakeholderMap(
    userProfile: UserProfile,
    context: SessionContext
  ): Record<string, string[]> {
    const stakeholders: Record<string, string[]> = {
      primary: [],
      secondary: [],
      external: []
    };
    
    // Role-based stakeholders
    switch (userProfile.role) {
      case 'leader':
        stakeholders.primary = ['Executive team', 'Board members', 'Department heads'];
        stakeholders.secondary = ['All staff', 'Key customers'];
        stakeholders.external = ['Investors', 'Partners', 'Regulators'];
        break;
      case 'supporter':
        stakeholders.primary = ['Direct team members', 'Manager'];
        stakeholders.secondary = ['Cross-functional teams', 'End users'];
        stakeholders.external = ['Vendors', 'Support providers'];
        break;
      default:
        stakeholders.primary = ['Team members', 'Direct supervisor'];
        stakeholders.secondary = ['Other departments'];
        stakeholders.external = ['External users'];
    }
    
    // Industry-specific stakeholders
    if (userProfile.industry === 'non-profit') {
      stakeholders.external.push('Donors', 'Beneficiaries', 'Volunteers');
    }
    if (userProfile.industry === 'healthcare') {
      stakeholders.external.push('Patients', 'Insurance providers', 'Regulatory bodies');
    }
    
    return stakeholders;
  }

  /**
   * Generate or select a question
   */
  private async generateOrSelectQuestion(
    context: QuestionGenerationContext,
    userProfile: UserProfile,
    session: QuestionnaireSession
  ): Promise<Question> {
    // First, try to find an existing question that fits
    const existingQuestion = await this.findExistingQuestion(context, session);
    
    if (existingQuestion) {
      return existingQuestion;
    }
    
    // Generate a new question using AI
    return await this.generateNewQuestion(context, userProfile, session);
  }

  /**
   * Find an existing question that fits the context
   */
  private async findExistingQuestion(
    context: QuestionGenerationContext,
    session: QuestionnaireSession
  ): Promise<Question | null> {
    // Get answered question IDs
    const answeredIds = await prisma.questionResponse.findMany({
      where: { sessionId: session.id },
      select: { questionId: true }
    });
    
    const answeredQuestionIds = answeredIds.map(r => r.questionId);
    
    // Find questions matching the track
    const trackQuestions = await prisma.question.findMany({
      where: {
        active: true,
        category: context.track,
        id: { notIn: answeredQuestionIds }
      },
      orderBy: { order: 'asc' }
    });
    
    if (trackQuestions.length > 0) {
      // Select based on depth
      const depthIndex = context.depth === 'surface' ? 0 : 
                        context.depth === 'intermediate' ? Math.floor(trackQuestions.length / 2) :
                        trackQuestions.length - 1;
      
      return trackQuestions[Math.min(depthIndex, trackQuestions.length - 1)];
    }
    
    return null;
  }

  /**
   * Generate a new question using AI
   */
  private async generateNewQuestion(
    context: QuestionGenerationContext,
    userProfile: UserProfile,
    session: QuestionnaireSession
  ): Promise<Question> {
    // Get track-specific questions as examples
    const trackQuestions = this.tracks[context.track]?.questions || [];
    
    // Build adaptive prompt
    const adaptiveResult = await adaptivePromptService.generateAdaptivePrompt(
      'dynamic-question-generation',
      userProfile,
      session,
      {
        track: context.track,
        depth: context.depth,
        exampleQuestions: trackQuestions,
        concerns: context.identifiedConcerns,
        stakeholders: context.stakeholderMap
      }
    );
    
    // Generate question using Claude
    const systemPrompt = `You are an expert consultant helping create an adaptive questionnaire for AI implementation.
    
${adaptiveResult.prompt}

Generate a single, specific question that:
1. Fits the ${context.track} track
2. Is appropriate for ${context.depth} depth
3. Builds on previous responses
4. Uses first-principles thinking
5. Is actionable and specific

Format as JSON:
{
  "question": "The question text",
  "type": "TEXT|SINGLE_CHOICE|MULTIPLE_CHOICE|SCALE|NUMBER",
  "options": ["option1", "option2"] // if applicable,
  "metadata": {
    "followUpTriggers": ["keyword1", "keyword2"],
    "requiredForTrack": "${context.track}",
    "depth": "${context.depth}"
  }
}`;

    const userMessage = `Previous responses summary:
${JSON.stringify(context.previousResponses.slice(-3), null, 2)}

Identified concerns: ${context.identifiedConcerns.join(', ')}

Generate the next question for the ${context.track} track.`;

    const response = await claudeService.sendMessage(
      [{ role: 'user', content: userMessage }],
      systemPrompt
    );
    
    // Parse response
    let questionData;
    try {
      questionData = JSON.parse(response.content);
    } catch {
      // Fallback to a default question from the track
      questionData = {
        question: trackQuestions[0] || 'What are your main objectives for this initiative?',
        type: 'TEXT',
        metadata: { track: context.track, depth: context.depth }
      };
    }
    
    // Create question in database
    const question = await prisma.question.create({
      data: {
        text: questionData.question,
        type: questionData.type || 'TEXT',
        category: context.track,
        aiPrompt: adaptiveResult.prompt,
        metadata: questionData.metadata || {},
        required: context.depth === 'deep',
        active: true
      }
    });
    
    return question;
  }

  /**
   * Generate educational content for a question
   */
  private async generateEducationalContent(
    question: Question,
    userProfile: UserProfile,
    context: SessionContext
  ): Promise<EducationalContent> {
    // Build adaptive prompt for educational content
    const adaptiveResult = await adaptivePromptService.generateAdaptivePrompt(
      'educational-content-generation',
      userProfile,
      context.sessionId as any,
      {
        question: question.text,
        category: question.category,
        userContext: context
      }
    );
    
    const systemPrompt = `Generate educational content for this question that helps the user understand its importance.
    
${adaptiveResult.prompt}

Provide content that is:
1. Tailored to ${userProfile.industry || 'general'} industry
2. Appropriate for tech comfort level ${userProfile.techComfortLevel || 5}/10
3. Explains using first principles
4. Includes stakeholder perspectives
5. Provides actionable guidance

Format as JSON with these exact fields:
{
  "whyItMatters": "Brief explanation of why this question is important",
  "stakeholderImpact": "How different stakeholders are affected",
  "bestPractice": "Research-backed best practice guidance",
  "commonPitfalls": "What to avoid or watch out for",
  "industrySpecific": "Specific guidance for their industry"
}`;

    const response = await claudeService.sendMessage(
      [{ role: 'user', content: `Question: ${question.text}` }],
      systemPrompt
    );
    
    try {
      return JSON.parse(response.content);
    } catch {
      // Fallback educational content
      return {
        whyItMatters: 'This question helps identify key requirements and constraints for your implementation.',
        stakeholderImpact: 'Your response will affect how the solution is designed and who needs to be involved.',
        bestPractice: 'Consider both immediate needs and long-term scalability in your response.',
        commonPitfalls: 'Avoid being too vague or overly ambitious without considering resource constraints.',
        industrySpecific: `In the ${userProfile.industry || 'your'} industry, this is particularly important for compliance and operational efficiency.`
      };
    }
  }

  /**
   * Identify follow-up questions
   */
  private identifyFollowUps(
    question: Question,
    track: QuestionTrack,
    context: SessionContext
  ): string[] {
    const followUps: string[] = [];
    
    // Get track-specific follow-ups
    const trackQuestions = this.tracks[track]?.questions || [];
    
    // Find questions that haven't been asked yet
    const askedQuestions = context.responses.map(r => r.question.toLowerCase());
    
    for (const q of trackQuestions) {
      if (!askedQuestions.some(asked => asked.includes(q.toLowerCase().substring(0, 20)))) {
        followUps.push(q);
        if (followUps.length >= 3) break;
      }
    }
    
    // Add cross-track follow-ups based on themes
    if (context.themes.includes('security') && track !== 'governance') {
      followUps.push('What are your data security requirements?');
    }
    if (context.themes.includes('efficiency') && track !== 'implementation') {
      followUps.push('Which processes would benefit most from automation?');
    }
    
    return followUps.slice(0, 3);
  }

  /**
   * Explain why this question was chosen
   */
  private explainQuestionChoice(
    track: QuestionTrack,
    depth: 'surface' | 'intermediate' | 'deep',
    context: SessionContext
  ): string {
    const reasons: string[] = [];
    
    reasons.push(`Selected ${track} track based on identified themes: ${context.themes.join(', ')}.`);
    reasons.push(`Question depth is ${depth} based on ${context.responses.length} previous responses.`);
    
    if (context.themes.includes('security')) {
      reasons.push('Security concerns detected, emphasizing governance considerations.');
    }
    if (context.themes.includes('efficiency')) {
      reasons.push('Efficiency focus identified, exploring implementation opportunities.');
    }
    
    return reasons.join(' ');
  }

  /**
   * Get questions for a specific track
   */
  async getTrackQuestions(track: QuestionTrack): Promise<TrackQuestion[]> {
    const trackData = this.tracks[track];
    if (!trackData) return [];
    
    return trackData.questions.map((q, index) => ({
      text: q,
      track,
      priority: index + 1,
      followUpTriggers: trackData.triggerKeywords,
      educationalContext: {
        whyItMatters: `This question is crucial for ${trackData.name} planning.`,
        bestPractice: 'Provide specific, measurable responses when possible.',
        commonPitfall: 'Avoid vague or overly broad answers.'
      }
    }));
  }

  /**
   * Analyze response patterns to adjust questioning
   */
  async analyzeResponsePatterns(sessionId: string): Promise<{
    dominantTrack: QuestionTrack;
    suggestedPivot?: QuestionTrack;
    responseQuality: 'brief' | 'moderate' | 'detailed';
    engagementLevel: 'low' | 'medium' | 'high';
  }> {
    const context = await sessionContextService.getSessionContext(sessionId);
    
    // Count responses by track
    const trackCounts: Record<QuestionTrack, number> = {
      governance: 0,
      implementation: 0,
      ethics: 0,
      change: 0,
      general: 0
    };
    
    // Analyze response length and quality
    let totalResponseLength = 0;
    let detailedResponses = 0;
    
    for (const response of context.responses) {
      const responseText = JSON.stringify(response.answer);
      totalResponseLength += responseText.length;
      
      if (responseText.length > 100) detailedResponses++;
      
      // Categorize by keywords
      for (const [track, data] of Object.entries(this.tracks)) {
        if (data.triggerKeywords.some(kw => responseText.toLowerCase().includes(kw))) {
          trackCounts[track as QuestionTrack]++;
        }
      }
    }
    
    // Determine dominant track
    let dominantTrack: QuestionTrack = 'general';
    let maxCount = 0;
    
    for (const [track, count] of Object.entries(trackCounts)) {
      if (count > maxCount) {
        maxCount = count;
        dominantTrack = track as QuestionTrack;
      }
    }
    
    // Suggest pivot if stuck on one track
    let suggestedPivot: QuestionTrack | undefined;
    if (maxCount > context.responses.length * 0.6) {
      // Over 60% on one track, suggest exploring another
      const underexploredTracks = Object.entries(trackCounts)
        .filter(([t, c]) => t !== dominantTrack && c < 2)
        .map(([t]) => t as QuestionTrack);
      
      if (underexploredTracks.length > 0) {
        suggestedPivot = underexploredTracks[0];
      }
    }
    
    // Determine response quality
    const avgResponseLength = totalResponseLength / context.responses.length;
    const responseQuality = avgResponseLength < 50 ? 'brief' :
                           avgResponseLength < 150 ? 'moderate' : 'detailed';
    
    // Determine engagement level
    const engagementLevel = detailedResponses < context.responses.length * 0.3 ? 'low' :
                           detailedResponses < context.responses.length * 0.6 ? 'medium' : 'high';
    
    return {
      dominantTrack,
      suggestedPivot,
      responseQuality,
      engagementLevel
    };
  }
}

// Export singleton instance
export const dynamicQuestionService = new DynamicQuestionService();