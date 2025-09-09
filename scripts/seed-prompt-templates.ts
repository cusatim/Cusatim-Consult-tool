/**
 * Seed Prompt Templates Script
 * Initializes the database with all system prompt templates
 */

import { PrismaClient } from '@prisma/client';
import { systemPromptTemplates } from '../lib/ai/templates/system-prompts';

const prisma = new PrismaClient();

async function seedPromptTemplates() {
  console.log('🚀 Starting prompt template seeding...');
  
  try {
    // Clear existing templates (optional - comment out to preserve existing)
    // await prisma.aIPromptTemplate.deleteMany();
    // console.log('✅ Cleared existing templates');
    
    // Seed each template
    for (const template of systemPromptTemplates) {
      // Check if template already exists
      const existing = await prisma.aIPromptTemplate.findUnique({
        where: { name: template.name }
      });
      
      if (existing) {
        // Update existing template
        await prisma.aIPromptTemplate.update({
          where: { name: template.name },
          data: {
            category: template.category,
            template: template.template,
            variables: template.variables,
            conditions: template.conditions,
            version: template.version,
            isActive: template.isActive,
            updatedAt: new Date()
          }
        });
        console.log(`✅ Updated template: ${template.name}`);
      } else {
        // Create new template
        await prisma.aIPromptTemplate.create({
          data: {
            name: template.name,
            category: template.category,
            template: template.template,
            variables: template.variables,
            conditions: template.conditions,
            version: template.version,
            isActive: template.isActive,
            testGroup: null,
            performance: {
              successRate: 0,
              avgResponseTime: 0,
              userSatisfaction: 0,
              conversionRate: 0,
              sampleSize: 0
            }
          }
        });
        console.log(`✅ Created template: ${template.name}`);
      }
    }
    
    // Verify seeding
    const count = await prisma.aIPromptTemplate.count();
    console.log(`\n✅ Successfully seeded ${count} prompt templates`);
    
    // List all active templates
    const activeTemplates = await prisma.aIPromptTemplate.findMany({
      where: { isActive: true },
      select: { name: true, category: true, version: true }
    });
    
    console.log('\n📋 Active Templates:');
    activeTemplates.forEach(t => {
      console.log(`  - ${t.name} (${t.category}) v${t.version}`);
    });
    
  } catch (error) {
    console.error('❌ Error seeding prompt templates:', error);
    throw error;
  } finally {
    await prisma.$disconnect();
  }
}

// Run the seeding function
seedPromptTemplates()
  .then(() => {
    console.log('\n✨ Prompt template seeding completed successfully!');
    process.exit(0);
  })
  .catch((error) => {
    console.error('\n❌ Prompt template seeding failed:', error);
    process.exit(1);
  });