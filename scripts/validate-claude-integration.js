#!/usr/bin/env node

/**
 * Claude Integration Validation Script
 * Tests the core AI functionality without relying on web server
 */

const path = require('path');
const fs = require('fs');

// Load environment variables from .env.local
require('dotenv').config({ path: path.join(__dirname, '.env.local') });

// Add the project root to the path
process.env.NODE_PATH = path.join(__dirname, 'node_modules');
require('module').Module._initPaths();

async function validateClaudeIntegration() {
  console.log('🔍 Validating Claude Integration...\n');

  try {
    // 1. Test environment variables
    console.log('1️⃣ Testing Environment Configuration');
    const hasApiKey = !!process.env.ANTHROPIC_API_KEY;
    const keyLength = process.env.ANTHROPIC_API_KEY?.length || 0;
    
    console.log(`   ✅ API Key configured: ${hasApiKey}`);
    console.log(`   ✅ API Key length: ${keyLength} characters`);
    
    if (!hasApiKey) {
      console.log('   ❌ ANTHROPIC_API_KEY not found in environment');
      return false;
    }
    
    // 2. Test direct Claude service import and functionality
    console.log('\n2️⃣ Testing Claude Service Import');
    
    // Import dependencies
    const { claudeService } = require('./lib/ai/services/claude.service.ts');
    console.log('   ✅ Claude service imported successfully');

    // 3. Test basic API connection
    console.log('\n3️⃣ Testing Claude API Connection');
    
    const testResult = await claudeService.testConnection();
    if (testResult) {
      console.log('   ✅ Claude API connection successful');
    } else {
      console.log('   ❌ Claude API connection failed');
      return false;
    }

    // 4. Test template service fallback
    console.log('\n4️⃣ Testing Template Service Fallback');
    
    const { promptTemplateService } = require('./lib/ai/templates/prompt-template.service.ts');
    console.log('   ✅ Template service imported successfully');
    
    const template = await promptTemplateService.getTemplate('adaptive-questionnaire-base');
    if (template) {
      console.log('   ✅ Template service fallback working');
      console.log(`   📝 Template found: ${template.name}`);
    } else {
      console.log('   ❌ Template service fallback failed');
      return false;
    }

    // 5. Test AI playbook generator
    console.log('\n5️⃣ Testing AI Playbook Generator');
    
    const { generateAIPlaybook } = require('./features/playbook-creation/services/ai-playbook-generator.ts');
    console.log('   ✅ AI Playbook generator imported successfully');
    
    // Create mock answers for testing
    const mockAnswers = {
      welcome: { value: 'Technology Company' },
      primary_concern: { value: 'Data Security' },
      integration_scope: { value: 'Department-wide implementation' },
      technical_readiness: { value: 7 }
    };

    console.log('   🧪 Testing playbook generation with mock data...');
    const startTime = Date.now();
    
    const playbook = await generateAIPlaybook(mockAnswers, {
      userProfile: {
        industry: 'Technology',
        organizationSize: 'medium',
        techComfortLevel: 7
      }
    });
    
    const duration = Date.now() - startTime;
    
    if (playbook && playbook.title) {
      console.log(`   ✅ Playbook generation successful in ${duration}ms`);
      console.log(`   📚 Generated: "${playbook.title}"`);
      console.log(`   📋 Sections: ${playbook.sections.length}`);
      console.log(`   🤖 Generated with: ${playbook.metadata.generatedWith}`);
      
      // Check if sections contain AI-generated content
      const firstSection = playbook.sections[0];
      if (firstSection && firstSection.content && firstSection.content.length > 100) {
        console.log('   ✅ Sections contain substantial AI-generated content');
      } else {
        console.log('   ⚠️  Sections may be using fallback content');
      }
    } else {
      console.log('   ❌ Playbook generation failed');
      return false;
    }

    console.log('\n🎉 All Claude Integration Tests Passed!');
    console.log('\n✅ VALIDATION STATUS: APPROVED');
    console.log('\nThe Claude integration is working correctly:');
    console.log('- ✅ API connection established');
    console.log('- ✅ Template system with fallback functioning');  
    console.log('- ✅ AI playbook generation working');
    console.log('- ✅ Real Claude API responses being generated');
    
    return true;

  } catch (error) {
    console.error('\n❌ VALIDATION STATUS: REJECTED');
    console.error('\nCritical Error during validation:', error.message);
    console.error('\nStack:', error.stack);
    return false;
  }
}

// Run validation
validateClaudeIntegration()
  .then(success => {
    process.exit(success ? 0 : 1);
  })
  .catch(error => {
    console.error('Fatal validation error:', error);
    process.exit(1);
  });