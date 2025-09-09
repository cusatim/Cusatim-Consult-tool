/**
 * Seed Data for AI Prompt Templates
 * Initial templates for question generation and context analysis
 */

import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export const seedPromptTemplates = async () => {
  console.log('Seeding AI prompt templates...');

  const templates = [
    {
      name: 'question-generation',
      category: 'question',
      template: `You are helping create a personalized business questionnaire for a user in the {{userIndustry|technology}} industry.

User Profile:
- Role: {{userRole|business owner}}
- Organization Size: {{orgSize|small}}
- Tech Comfort Level: {{techComfort|5}}/10
- Risk Tolerance: {{riskTolerance|5}}/10

{{#each primaryGoals}}
- Goal: {{this}}
{{/each}}

{{#each challenges}}
- Challenge: {{this}}
{{/each}}

Context from previous responses:
{{contextSummary}}

{{IF:techComfort}}
Based on the user's technical comfort level, adjust the complexity of questions appropriately.
{{/IF:techComfort}}

Generate a relevant, specific question that:
1. Builds on previous responses
2. Helps achieve the user's goals
3. Addresses their challenges
4. Is appropriate for their technical level

Question number: {{questionNumber}}

Provide the question in this JSON format:
{
  "question": "Your question here",
  "type": "TEXT|SINGLE_CHOICE|MULTIPLE_CHOICE|SCALE|BOOLEAN|DATE|NUMBER",
  "options": ["option1", "option2"] // if applicable,
  "metadata": {
    "category": "category",
    "followUpHints": ["hint1", "hint2"],
    "importance": "high|medium|low"
  }
}`,
      variables: [
        'userIndustry',
        'userRole',
        'orgSize',
        'techComfort',
        'riskTolerance',
        'primaryGoals',
        'challenges',
        'contextSummary',
        'questionNumber'
      ],
      conditions: [
        {
          field: 'techComfort',
          operator: 'lessThan',
          value: 5,
          action: 'include',
          content: 'Keep questions simple and avoid technical jargon.'
        },
        {
          field: 'techComfort',
          operator: 'greaterThan',
          value: 7,
          action: 'include',
          content: 'You can use more technical terminology and ask about advanced concepts.'
        }
      ],
      version: '1.0.0',
      isActive: true,
      testGroup: 'default'
    },
    {
      name: 'context-analysis',
      category: 'analysis',
      template: `Analyze the following questionnaire responses to identify patterns and insights.

User Profile:
- Industry: {{userIndustry|general}}
- Role: {{userRole|user}}
- Organization Size: {{orgSize|medium}}

Responses so far:
{{#each responses}}
Q{{@index}}: {{this.question}}
A: {{this.answer}}
{{/each}}

Identify:
1. Main themes and patterns
2. Key business objectives
3. Primary challenges
4. Technology readiness
5. Recommended next steps

Provide analysis in JSON format:
{
  "themes": ["theme1", "theme2"],
  "objectives": ["objective1", "objective2"],
  "challenges": ["challenge1", "challenge2"],
  "techReadiness": "low|medium|high",
  "recommendations": ["recommendation1", "recommendation2"],
  "nextTopicSuggestion": "suggested topic for next questions"
}`,
      variables: [
        'userIndustry',
        'userRole',
        'orgSize',
        'responses'
      ],
      conditions: [],
      version: '1.0.0',
      isActive: true
    },
    {
      name: 'followup-question',
      category: 'question',
      template: `Based on the user's previous response, generate a follow-up question.

Previous Question: {{previousQuestion}}
Previous Answer: {{previousAnswer}}

User Context:
- Industry: {{userIndustry|general}}
- Current Theme: {{currentTheme|general}}

{{REPLACE:riskTolerance}}
Consider the user's risk tolerance ({{riskTolerance}}/10) when suggesting solutions.
{{/REPLACE:riskTolerance}}

Generate a natural follow-up question that:
1. Digs deeper into the topic
2. Clarifies any ambiguities
3. Explores implications
4. Maintains conversational flow

Format as JSON:
{
  "question": "Your follow-up question",
  "type": "question type",
  "rationale": "Why this question follows naturally"
}`,
      variables: [
        'previousQuestion',
        'previousAnswer',
        'userIndustry',
        'currentTheme',
        'riskTolerance'
      ],
      conditions: [
        {
          field: 'riskTolerance',
          operator: 'lessThan',
          value: 4,
          action: 'replace',
          content: 'Focus on low-risk, proven solutions in your follow-up.'
        },
        {
          field: 'riskTolerance',
          operator: 'greaterThan',
          value: 7,
          action: 'replace',
          content: 'Explore innovative and cutting-edge solutions in your follow-up.'
        }
      ],
      version: '1.0.0',
      isActive: true
    },
    {
      name: 'summary-generation',
      category: 'summary',
      template: `Create a comprehensive summary of the questionnaire session.

Session Information:
- Total Questions: {{totalQuestions}}
- Completion Rate: {{completionRate}}%
- Session Duration: {{sessionDuration}} minutes

User Profile:
{{#each userProfile}}
- {{@key}}: {{this}}
{{/each}}

Key Responses:
{{#each keyResponses}}
- {{this.question}}: {{this.answer}}
{{/each}}

Identified Themes: {{themes}}

Generate a summary that includes:
1. Executive overview
2. Key findings
3. Identified opportunities
4. Recommended actions
5. Next steps

Format as structured JSON for document generation.`,
      variables: [
        'totalQuestions',
        'completionRate',
        'sessionDuration',
        'userProfile',
        'keyResponses',
        'themes'
      ],
      conditions: [],
      version: '1.0.0',
      isActive: true
    },
    {
      name: 'document-generation',
      category: 'document',
      template: `Generate a {{documentType|playbook}} document based on questionnaire responses.

Document Title: {{title|Business Strategy Document}}

User Context:
- Industry: {{userIndustry}}
- Organization: {{orgSize}} size
- Primary Goals: {{primaryGoals}}

Content Sections:
{{#each sections}}
Section {{@index}}: {{this.title}}
Content: {{this.content}}
{{/each}}

Create a well-structured document with:
1. Executive Summary
2. Current State Analysis
3. Recommendations
4. Implementation Roadmap
5. Success Metrics

Use professional business language appropriate for {{userRole}} in {{userIndustry}}.`,
      variables: [
        'documentType',
        'title',
        'userIndustry',
        'orgSize',
        'primaryGoals',
        'userRole',
        'sections'
      ],
      conditions: [],
      version: '1.0.0',
      isActive: true
    }
  ];

  // Insert templates
  for (const template of templates) {
    try {
      await prisma.aIPromptTemplate.upsert({
        where: { name: template.name },
        update: {
          ...template,
          updatedAt: new Date()
        },
        create: template
      });
      console.log(`✓ Created/Updated template: ${template.name}`);
    } catch (error) {
      console.error(`✗ Error creating template ${template.name}:`, error);
    }
  }

  console.log('AI prompt templates seeding completed.');
};

// Run if executed directly
if (require.main === module) {
  seedPromptTemplates()
    .then(() => {
      console.log('Seeding completed successfully');
      process.exit(0);
    })
    .catch((error) => {
      console.error('Seeding failed:', error);
      process.exit(1);
    })
    .finally(() => {
      prisma.$disconnect();
    });
}