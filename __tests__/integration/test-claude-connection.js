#!/usr/bin/env node

/**
 * Test Claude API Connection and AI Playbook Generation
 * This script tests the end-to-end AI integration
 */

const path = require('path');

// Set up environment
require('dotenv').config({ path: path.join(__dirname, '.env.local') });

async function testClaudeConnection() {
  console.log('🧪 Testing Claude API Connection...');
  
  try {
    // Import the Claude service
    const { claudeService } = await import('./lib/ai/services/claude.service.ts');
    
    console.log('✅ Claude service imported successfully');
    console.log('🔑 API Key configured:', process.env.ANTHROPIC_API_KEY ? 'Yes' : 'No');
    
    // Test basic connection
    console.log('\n📡 Testing basic Claude API connection...');
    const testResponse = await claudeService.testConnection();
    
    if (testResponse) {
      console.log('✅ Claude API connection successful');
    } else {
      console.log('❌ Claude API connection failed');
      return false;
    }
    
    return true;
  } catch (error) {
    console.error('❌ Claude connection test failed:', error.message);
    return false;
  }
}

async function testTemplateService() {
  console.log('\n🧪 Testing Template Service with Fallback...');
  
  try {
    // Import the template service
    const { promptTemplateService } = await import('./lib/ai/templates/prompt-template.service.ts');
    
    console.log('✅ Template service imported successfully');
    
    // Test template retrieval
    console.log('\n📋 Testing template retrieval...');
    const template = await promptTemplateService.getTemplate('playbook-section-generation');
    
    if (template) {
      console.log('✅ Template retrieved successfully:', template.name);
      console.log('📝 Template source:', template.id === template.name ? 'Static fallback' : 'Database');
    } else {
      console.log('❌ Template retrieval failed');
      return false;
    }
    
    return true;
  } catch (error) {
    console.error('❌ Template service test failed:', error.message);
    return false;
  }
}

async function testAIPlaybookGeneration() {
  console.log('\n🧪 Testing AI Playbook Generation...');
  
  try {
    // Import the AI generator
    const { generateAIPlaybook } = await import('./features/playbook-creation/services/ai-playbook-generator.ts');
    
    console.log('✅ AI generator imported successfully');
    
    // Test with minimal answers
    const testAnswers = {
      welcome: { value: 'Technology Company' },
      primary_concern: { value: 'Ethical implications' },
      technical_readiness: { value: 7 }
    };
    
    const testProfile = {
      industry: 'Technology',
      role: 'CTO',
      organizationSize: '51-200 people',
      techComfortLevel: 8
    };
    
    console.log('\n🤖 Generating test playbook (this may take 30-60 seconds)...');
    
    const playbook = await generateAIPlaybook(testAnswers, { userProfile: testProfile });
    
    if (playbook && playbook.sections && playbook.sections.length > 0) {
      console.log('✅ AI Playbook generated successfully');
      console.log('📊 Generated sections:', playbook.sections.length);
      console.log('📝 Section titles:', playbook.sections.map(s => s.title).join(', '));
      console.log('🎯 Metadata:', JSON.stringify(playbook.metadata, null, 2));
    } else {
      console.log('❌ AI Playbook generation failed');
      return false;
    }
    
    return true;
  } catch (error) {
    console.error('❌ AI Playbook generation failed:', error.message);
    console.error('Stack trace:', error.stack);
    return false;
  }
}

async function runAllTests() {
  console.log('🚀 Starting Claude Integration Tests...\n');
  
  const results = [];
  
  // Test 1: Claude API Connection
  results.push(await testClaudeConnection());
  
  // Test 2: Template Service
  results.push(await testTemplateService());
  
  // Test 3: Full AI Generation (only if previous tests pass)
  if (results.every(r => r)) {
    results.push(await testAIPlaybookGeneration());
  } else {
    console.log('\n⚠️ Skipping AI generation test due to previous failures');
    results.push(false);
  }
  
  // Summary
  console.log('\n📊 Test Results Summary:');
  console.log('- Claude API Connection:', results[0] ? '✅' : '❌');
  console.log('- Template Service:', results[1] ? '✅' : '❌');
  console.log('- AI Playbook Generation:', results[2] ? '✅' : '❌');
  
  const passed = results.filter(r => r).length;
  console.log(`\n🎯 Overall: ${passed}/3 tests passed`);
  
  if (passed === 3) {
    console.log('🎉 All tests passed! Claude integration is working correctly.');
  } else {
    console.log('🔧 Some tests failed. Check the logs above for details.');
  }
  
  process.exit(passed === 3 ? 0 : 1);
}

// Run tests
runAllTests().catch(error => {
  console.error('💥 Test runner failed:', error);
  process.exit(1);
});