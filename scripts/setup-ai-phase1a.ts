#!/usr/bin/env node

/**
 * Setup Script for AI Phase 1A
 * Initializes prompt templates and sample questions for the AI questionnaire system
 */

import { PrismaClient } from '@prisma/client';
import { seedPromptTemplates } from '../prisma/seed-templates';

const prisma = new PrismaClient();

async function setupAIPhase1A() {
  console.log('🚀 Setting up AI Phase 1A...\n');

  try {
    // Step 1: Seed prompt templates
    console.log('📝 Seeding prompt templates...');
    await seedPromptTemplates();

    // Step 2: Create sample questions
    console.log('\n📋 Creating sample questions...');
    await createSampleQuestions();

    // Step 3: Verify Claude API connection
    console.log('\n🔌 Verifying Claude API connection...');
    await verifyClaudeConnection();

    // Step 4: Create test user profile (optional)
    console.log('\n👤 Creating test user profile...');
    await createTestUserProfile();

    console.log('\n✅ AI Phase 1A setup completed successfully!');
    console.log('\n📊 Summary:');
    await printSummary();

  } catch (error) {
    console.error('\n❌ Setup failed:', error);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

async function createSampleQuestions() {
  const questions = [
    {
      text: 'What is your organization\'s primary industry?',
      type: 'SINGLE_CHOICE' as const,
      category: 'profile',
      order: 1,
      required: true,
      metadata: {
        options: ['Technology', 'Finance', 'Healthcare', 'Retail', 'Manufacturing', 'Education', 'Other'],
        isTechnical: false
      }
    },
    {
      text: 'What is your role in the organization?',
      type: 'SINGLE_CHOICE' as const,
      category: 'profile',
      order: 2,
      required: true,
      metadata: {
        options: ['CEO/Founder', 'CTO/VP Engineering', 'Product Manager', 'Developer', 'Consultant', 'Other'],
        isTechnical: false
      }
    },
    {
      text: 'How many employees does your organization have?',
      type: 'SINGLE_CHOICE' as const,
      category: 'profile',
      order: 3,
      required: false,
      metadata: {
        options: ['1-10', '11-50', '51-200', '201-1000', '1000+'],
        isTechnical: false
      }
    },
    {
      text: 'On a scale of 1-10, how would you rate your technical comfort level?',
      type: 'SCALE' as const,
      category: 'profile',
      order: 4,
      required: true,
      metadata: {
        min: 1,
        max: 10,
        isTechnical: false
      }
    },
    {
      text: 'What are your top 3 business priorities for the next 12 months?',
      type: 'TEXT' as const,
      category: 'goals',
      order: 5,
      required: true,
      metadata: {
        maxLength: 500,
        isTechnical: false
      }
    },
    {
      text: 'What are the biggest challenges your organization is currently facing?',
      type: 'TEXT' as const,
      category: 'challenges',
      order: 6,
      required: true,
      metadata: {
        maxLength: 1000,
        isTechnical: false
      }
    },
    {
      text: 'Do you currently have any digital transformation initiatives underway?',
      type: 'BOOLEAN' as const,
      category: 'technology',
      order: 7,
      required: false,
      dependencies: [
        {
          questionId: '', // Will be filled after creation
          condition: 'value_greater',
          value: 5
        }
      ],
      metadata: {
        isTechnical: true,
        techLevel: 'basic'
      }
    },
    {
      text: 'Which cloud providers does your organization currently use?',
      type: 'MULTIPLE_CHOICE' as const,
      category: 'technology',
      order: 8,
      required: false,
      metadata: {
        options: ['AWS', 'Azure', 'Google Cloud', 'IBM Cloud', 'Oracle Cloud', 'None', 'Other'],
        isTechnical: true,
        techLevel: 'intermediate'
      }
    },
    {
      text: 'How important is data security and compliance to your organization?',
      type: 'SCALE' as const,
      category: 'security',
      order: 9,
      required: true,
      metadata: {
        min: 1,
        max: 10,
        isTechnical: false
      }
    },
    {
      text: 'What is your approximate annual technology budget?',
      type: 'SINGLE_CHOICE' as const,
      category: 'budget',
      order: 10,
      required: false,
      metadata: {
        options: ['< $10K', '$10K - $50K', '$50K - $200K', '$200K - $1M', '> $1M', 'Prefer not to say'],
        isTechnical: false
      }
    }
  ];

  for (const question of questions) {
    try {
      const existing = await prisma.question.findFirst({
        where: { text: question.text }
      });

      if (!existing) {
        await prisma.question.create({
          data: {
            ...question,
            active: true
          }
        });
        console.log(`  ✓ Created question: "${question.text.substring(0, 50)}..."`);
      } else {
        console.log(`  - Question already exists: "${question.text.substring(0, 50)}..."`);
      }
    } catch (error) {
      console.error(`  ✗ Error creating question: ${error}`);
    }
  }
}

async function verifyClaudeConnection() {
  if (!process.env.ANTHROPIC_API_KEY) {
    console.log('  ⚠️  ANTHROPIC_API_KEY not set - skipping connection test');
    console.log('     Set ANTHROPIC_API_KEY in your .env file to enable Claude AI features');
    return;
  }

  try {
    // Import dynamically to avoid issues if API key is not set
    const { ClaudeService } = await import('../lib/ai/services/claude.service');
    const claudeService = new ClaudeService();
    
    const isConnected = await claudeService.testConnection();
    
    if (isConnected) {
      console.log('  ✓ Claude API connection successful');
    } else {
      console.log('  ✗ Claude API connection failed');
    }
  } catch (error) {
    console.log('  ✗ Could not verify Claude API connection:', error);
  }
}

async function createTestUserProfile() {
  // Check if a test user exists
  const testUser = await prisma.user.findFirst({
    where: { email: 'ai-test@example.com' }
  });

  if (testUser) {
    console.log('  - Test user already exists');
    
    // Check if profile exists
    const profile = await prisma.userProfile.findUnique({
      where: { userId: testUser.id }
    });

    if (!profile) {
      await prisma.userProfile.create({
        data: {
          userId: testUser.id,
          industry: 'Technology',
          role: 'Product Manager',
          organizationSize: '51-200',
          techComfortLevel: 7,
          riskTolerance: 6,
          primaryGoals: ['Improve efficiency', 'Reduce costs', 'Scale operations'],
          challenges: ['Legacy systems', 'Limited resources', 'Technical debt']
        }
      });
      console.log('  ✓ Created test user profile');
    } else {
      console.log('  - Test user profile already exists');
    }
  } else {
    console.log('  - No test user found (create one with email: ai-test@example.com)');
  }
}

async function printSummary() {
  const templateCount = await prisma.aIPromptTemplate.count({ where: { isActive: true } });
  const questionCount = await prisma.question.count({ where: { active: true } });
  const profileCount = await prisma.userProfile.count();

  console.log(`  • Active prompt templates: ${templateCount}`);
  console.log(`  • Active questions: ${questionCount}`);
  console.log(`  • User profiles: ${profileCount}`);
  
  console.log('\n🎯 Next Steps:');
  console.log('  1. Set ANTHROPIC_API_KEY in your .env file');
  console.log('  2. Run the application: npm run dev');
  console.log('  3. Test the AI questionnaire through GraphQL mutations');
  console.log('  4. Monitor AI interactions in the database');
}

// Run the setup
setupAIPhase1A().catch(console.error);