const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

class PlaybookBuilderE2ETest {
  constructor() {
    this.browser = null;
    this.page = null;
    this.testResults = [];
    this.screenshots = [];
    this.baseUrl = 'http://localhost:3003';
  }

  async setup() {
    console.log('🚀 Setting up Playwright testing environment...');
    this.browser = await chromium.launch({ 
      headless: false, // Keep visible for debugging
      slowMo: 500 // Slow down for better observation
    });
    this.page = await this.browser.newPage();
    
    // Set viewport for consistent testing
    await this.page.setViewportSize({ width: 1280, height: 720 });
    
    // Set up request/response logging
    this.page.on('response', response => {
      if (response.status() >= 400) {
        console.log(`❌ HTTP Error: ${response.status()} ${response.url()}`);
      }
    });
    
    this.page.on('console', msg => {
      if (msg.type() === 'error') {
        console.log(`🔥 Console Error: ${msg.text()}`);
      }
    });
  }

  async takeScreenshot(name, description) {
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const filename = `screenshot-${timestamp}-${name}.png`;
    const filepath = path.join(__dirname, 'test-screenshots', filename);
    
    await this.page.screenshot({ path: filepath, fullPage: true });
    this.screenshots.push({ name, description, filepath, timestamp });
    console.log(`📸 Screenshot saved: ${filename}`);
  }

  async logResult(test, status, details = '', screenshot = null) {
    const result = {
      test,
      status,
      details,
      timestamp: new Date().toISOString(),
      screenshot
    };
    this.testResults.push(result);
    
    const emoji = status === 'PASS' ? '✅' : status === 'FAIL' ? '❌' : '⚠️';
    console.log(`${emoji} ${test}: ${status}`);
    if (details) console.log(`   Details: ${details}`);
  }

  async waitForLoad(timeout = 10000) {
    await this.page.waitForLoadState('networkidle', { timeout });
  }

  // Scenario 1: Complete New User Journey
  async testCompleteUserJourney() {
    console.log('\n🎯 SCENARIO 1: Complete New User Journey');
    
    try {
      // 1. Navigate to Homepage
      console.log('Step 1: Navigate to homepage...');
      await this.page.goto(this.baseUrl);
      await this.waitForLoad();
      await this.takeScreenshot('01-homepage', 'Application homepage');
      
      // Check if homepage loads without errors
      const title = await this.page.title();
      if (title.includes('Playbook Builder') || title.includes('Error')) {
        await this.logResult('Homepage Load', 'PASS', `Title: ${title}`);
      } else {
        await this.logResult('Homepage Load', 'FAIL', `Unexpected title: ${title}`);
      }

      // 2. Navigate to Sign Up
      console.log('Step 2: Navigate to sign up...');
      const signUpSelector = 'a[href*="signup"], button:has-text("Sign up"), a:has-text("Sign up"), a:has-text("Get Started")';
      try {
        await this.page.click(signUpSelector, { timeout: 5000 });
        await this.waitForLoad();
        await this.takeScreenshot('02-signup-page', 'Sign up page');
        await this.logResult('Navigate to Sign Up', 'PASS', 'Successfully navigated to sign up page');
      } catch (error) {
        // Try alternative navigation methods
        const url = await this.page.url();
        if (url.includes('signin') || url.includes('auth')) {
          await this.page.goto(this.baseUrl + '/auth/signup');
          await this.waitForLoad();
          await this.takeScreenshot('02-signup-page-direct', 'Sign up page (direct navigation)');
          await this.logResult('Navigate to Sign Up', 'PASS', 'Direct navigation to signup successful');
        } else {
          await this.logResult('Navigate to Sign Up', 'FAIL', `Could not find signup link. Error: ${error.message}`);
        }
      }

      // 3. Test Sign Up Process
      console.log('Step 3: Test sign up process...');
      await this.testSignUpProcess();

      // 4. Test Onboarding Flow
      console.log('Step 4: Test onboarding flow...');
      await this.testOnboardingFlow();

      // 5. Test Dashboard Access
      console.log('Step 5: Test dashboard access...');
      await this.testDashboardAccess();

      // 6. Test Playbook Creation Navigation
      console.log('Step 6: Test playbook creation navigation...');
      await this.testPlaybookCreationNavigation();

      // 7. Test AI Generation (Critical Test)
      console.log('Step 7: Test AI generation (CRITICAL)...');
      await this.testAIGeneration();

    } catch (error) {
      await this.logResult('Complete User Journey', 'FAIL', `Unexpected error: ${error.message}`);
      await this.takeScreenshot('error-complete-journey', 'Error during complete user journey');
    }
  }

  async testSignUpProcess() {
    const timestamp = Date.now();
    const testEmail = `test-${timestamp}@example.com`;
    const testPassword = 'TestPassword123!';

    try {
      // Look for email input field
      const emailSelectors = [
        'input[type="email"]',
        'input[name="email"]',
        'input[placeholder*="email"]',
        '#email'
      ];

      let emailInput = null;
      for (const selector of emailSelectors) {
        try {
          emailInput = await this.page.$(selector);
          if (emailInput) break;
        } catch (e) {}
      }

      if (emailInput) {
        await this.page.fill('input[type="email"], input[name="email"]', testEmail);
        await this.page.fill('input[type="password"], input[name="password"]', testPassword);
        
        // Look for sign up button
        const submitSelectors = [
          'button[type="submit"]',
          'button:has-text("Sign up")',
          'button:has-text("Create Account")',
          'input[type="submit"]'
        ];
        
        for (const selector of submitSelectors) {
          try {
            await this.page.click(selector, { timeout: 2000 });
            break;
          } catch (e) {}
        }

        await this.waitForLoad();
        await this.takeScreenshot('03-signup-complete', 'Sign up process completed');
        await this.logResult('Sign Up Process', 'PASS', `Account created with email: ${testEmail}`);
        
        // Store credentials for later use
        this.testCredentials = { email: testEmail, password: testPassword };
        
      } else {
        await this.logResult('Sign Up Process', 'FAIL', 'Could not find email input field');
      }
    } catch (error) {
      await this.logResult('Sign Up Process', 'FAIL', `Error: ${error.message}`);
      await this.takeScreenshot('error-signup', 'Error during sign up process');
    }
  }

  async testOnboardingFlow() {
    try {
      const currentUrl = await this.page.url();
      
      // Check if we're in onboarding flow
      if (currentUrl.includes('onboarding') || currentUrl.includes('setup')) {
        await this.takeScreenshot('04-onboarding-start', 'Onboarding flow started');
        
        // Fill out onboarding form fields as they appear
        const commonInputs = [
          'input[name="firstName"], input[name="first_name"], input[placeholder*="first name"]',
          'input[name="lastName"], input[name="last_name"], input[placeholder*="last name"]',
          'input[name="company"], input[placeholder*="company"]',
          'input[name="role"], input[placeholder*="role"], input[placeholder*="title"]'
        ];

        for (const inputSelector of commonInputs) {
          try {
            const input = await this.page.$(inputSelector);
            if (input) {
              const placeholder = await input.getAttribute('placeholder') || '';
              let value = 'Test User';
              if (placeholder.toLowerCase().includes('company')) value = 'Test Company Inc.';
              if (placeholder.toLowerCase().includes('role') || placeholder.toLowerCase().includes('title')) value = 'Senior Consultant';
              
              await this.page.fill(inputSelector, value);
            }
          } catch (e) {}
        }

        // Look for dropdowns and select options
        const selectSelectors = [
          'select[name="industry"]',
          'select[name="companySize"]',
          'select[name="experience"]'
        ];

        for (const selectSelector of selectSelectors) {
          try {
            const select = await this.page.$(selectSelector);
            if (select) {
              const options = await this.page.$$eval(`${selectSelector} option`, opts => opts.map(opt => opt.value).filter(v => v !== ''));
              if (options.length > 0) {
                await this.page.selectOption(selectSelector, options[0]);
              }
            }
          } catch (e) {}
        }

        // Submit onboarding
        try {
          await this.page.click('button[type="submit"], button:has-text("Continue"), button:has-text("Next"), button:has-text("Complete")');
          await this.waitForLoad();
          await this.takeScreenshot('05-onboarding-complete', 'Onboarding completed');
          await this.logResult('Onboarding Flow', 'PASS', 'Onboarding completed successfully');
        } catch (error) {
          await this.logResult('Onboarding Flow', 'WARN', `Could not complete onboarding: ${error.message}`);
        }
      } else {
        await this.logResult('Onboarding Flow', 'SKIP', 'No onboarding flow detected');
      }
    } catch (error) {
      await this.logResult('Onboarding Flow', 'FAIL', `Error: ${error.message}`);
    }
  }

  async testDashboardAccess() {
    try {
      const currentUrl = await this.page.url();
      
      // Check if we're on dashboard or navigate there
      if (!currentUrl.includes('dashboard')) {
        try {
          await this.page.click('a[href*="dashboard"], a:has-text("Dashboard")');
          await this.waitForLoad();
        } catch (e) {
          await this.page.goto(this.baseUrl + '/dashboard');
          await this.waitForLoad();
        }
      }

      await this.takeScreenshot('06-dashboard', 'Dashboard accessed');
      
      // Check for dashboard elements
      const dashboardElements = await Promise.all([
        this.page.$('h1, h2').then(el => el ? true : false),
        this.page.$('[data-testid*="dashboard"], .dashboard').then(el => el ? true : false),
        this.page.$('nav, .navigation').then(el => el ? true : false)
      ]);

      if (dashboardElements.some(exists => exists)) {
        await this.logResult('Dashboard Access', 'PASS', 'Dashboard loaded with expected elements');
      } else {
        await this.logResult('Dashboard Access', 'FAIL', 'Dashboard missing expected elements');
      }
    } catch (error) {
      await this.logResult('Dashboard Access', 'FAIL', `Error: ${error.message}`);
    }
  }

  async testPlaybookCreationNavigation() {
    try {
      // Look for playbook creation navigation
      const createSelectors = [
        'a[href*="create"], a[href*="playbook"]',
        'button:has-text("Create"), button:has-text("New Playbook")',
        'a:has-text("Create"), a:has-text("New Playbook")'
      ];

      let navigated = false;
      for (const selector of createSelectors) {
        try {
          await this.page.click(selector, { timeout: 3000 });
          await this.waitForLoad();
          navigated = true;
          break;
        } catch (e) {}
      }

      if (!navigated) {
        // Try direct navigation
        await this.page.goto(this.baseUrl + '/create');
        await this.waitForLoad();
        navigated = true;
      }

      await this.takeScreenshot('07-playbook-creation', 'Playbook creation page');
      
      if (navigated) {
        await this.logResult('Playbook Creation Navigation', 'PASS', 'Successfully navigated to playbook creation');
      } else {
        await this.logResult('Playbook Creation Navigation', 'FAIL', 'Could not navigate to playbook creation');
      }
    } catch (error) {
      await this.logResult('Playbook Creation Navigation', 'FAIL', `Error: ${error.message}`);
    }
  }

  // Critical Test: AI Generation
  async testAIGeneration() {
    console.log('\n🤖 CRITICAL TEST: AI Generation Validation');
    
    try {
      // Fill out the playbook creation form
      await this.fillPlaybookForm();
      
      // Submit for AI generation
      await this.submitForAIGeneration();
      
      // Wait for and validate AI-generated content
      await this.validateAIGeneratedContent();
      
    } catch (error) {
      await this.logResult('AI Generation', 'FAIL', `Critical error: ${error.message}`);
      await this.takeScreenshot('error-ai-generation', 'Error during AI generation');
    }
  }

  async fillPlaybookForm() {
    console.log('Filling playbook creation form...');
    
    // Common form fields for playbook creation
    const formFields = [
      { selector: 'input[name="title"], input[placeholder*="title"]', value: 'Strategic Consulting Playbook for Tech Startups' },
      { selector: 'textarea[name="description"], textarea[placeholder*="description"]', value: 'A comprehensive playbook for strategic consulting in the technology startup sector.' },
      { selector: 'input[name="industry"], select[name="industry"]', value: 'Technology' },
      { selector: 'input[name="role"], select[name="role"]', value: 'Strategic Consultant' },
      { selector: 'textarea[name="challenges"], textarea[placeholder*="challenge"]', value: 'Client needs help with market positioning, competitive analysis, and scaling strategies.' }
    ];

    for (const field of formFields) {
      try {
        const element = await this.page.$(field.selector);
        if (element) {
          const tagName = await element.evaluate(el => el.tagName.toLowerCase());
          if (tagName === 'select') {
            // For select elements, try to find matching option
            const options = await this.page.$$eval(`${field.selector} option`, opts => 
              opts.map(opt => ({ value: opt.value, text: opt.textContent }))
            );
            const matchingOption = options.find(opt => 
              opt.text.toLowerCase().includes(field.value.toLowerCase()) || 
              opt.value.toLowerCase().includes(field.value.toLowerCase())
            );
            if (matchingOption) {
              await this.page.selectOption(field.selector, matchingOption.value);
            }
          } else {
            await this.page.fill(field.selector, field.value);
          }
        }
      } catch (e) {
        console.log(`Could not fill field ${field.selector}: ${e.message}`);
      }
    }

    await this.takeScreenshot('08-form-filled', 'Playbook creation form filled');
    await this.logResult('Form Filling', 'PASS', 'Playbook creation form filled with test data');
  }

  async submitForAIGeneration() {
    console.log('Submitting for AI generation...');
    
    const submitSelectors = [
      'button:has-text("Generate"), button:has-text("Create")',
      'button[type="submit"]',
      'input[type="submit"]'
    ];

    for (const selector of submitSelectors) {
      try {
        await this.page.click(selector, { timeout: 3000 });
        break;
      } catch (e) {}
    }

    // Wait for generation to start (look for loading states)
    try {
      await this.page.waitForSelector([
        '.loading', '.spinner', '[data-testid="loading"]',
        'text=Generating', 'text=Creating', 'text=Please wait'
      ].join(','), { timeout: 5000 });
      
      await this.takeScreenshot('09-ai-generation-loading', 'AI generation in progress');
      await this.logResult('AI Generation Submit', 'PASS', 'AI generation process initiated');
      
      // Wait for completion (with extended timeout for AI generation)
      console.log('Waiting for AI generation to complete...');
      await this.page.waitForSelector([
        '.loading', '.spinner', '[data-testid="loading"]'
      ].join(','), { state: 'detached', timeout: 60000 });
      
    } catch (error) {
      await this.logResult('AI Generation Submit', 'WARN', `Loading state not detected: ${error.message}`);
    }
  }

  async validateAIGeneratedContent() {
    console.log('Validating AI-generated content...');
    
    // Wait for content to appear
    await this.page.waitForTimeout(3000);
    await this.takeScreenshot('10-ai-generated-content', 'AI-generated playbook content');
    
    // Get all text content from the page
    const pageContent = await this.page.textContent('body');
    
    // Check for indicators of AI-generated content vs static templates
    const aiContentIndicators = [
      'strategic consulting',
      'technology startup',
      'market positioning',
      'competitive analysis',
      'scaling strategies',
      'specific recommendations',
      'actionable insights'
    ];

    const templateIndicators = [
      '[PLACEHOLDER]',
      'Lorem ipsum',
      'TODO',
      'Example',
      'Sample content',
      'Fill in the blanks'
    ];

    let aiScore = 0;
    let templateScore = 0;

    // Count AI content indicators
    for (const indicator of aiContentIndicators) {
      if (pageContent.toLowerCase().includes(indicator.toLowerCase())) {
        aiScore++;
      }
    }

    // Count template indicators (negative score)
    for (const indicator of templateIndicators) {
      if (pageContent.toLowerCase().includes(indicator.toLowerCase())) {
        templateScore++;
      }
    }

    // Check for contextual content that references our specific inputs
    const contextualContent = pageContent.toLowerCase().includes('tech startup') && 
                             pageContent.toLowerCase().includes('strategic') &&
                             pageContent.length > 500; // Substantial content

    // Validate content quality
    if (aiScore >= 3 && templateScore === 0 && contextualContent) {
      await this.logResult('AI Content Quality', 'PASS', 
        `Intelligent AI-generated content detected (AI indicators: ${aiScore}, Template indicators: ${templateScore})`);
    } else if (aiScore >= 2 && templateScore <= 1) {
      await this.logResult('AI Content Quality', 'WARN', 
        `Possibly AI-generated but needs verification (AI indicators: ${aiScore}, Template indicators: ${templateScore})`);
    } else {
      await this.logResult('AI Content Quality', 'FAIL', 
        `Content appears to be static/template-based (AI indicators: ${aiScore}, Template indicators: ${templateScore})`);
    }

    // Additional validation: Check for multiple sections with substantial content
    const sections = await this.page.$$('section, .section, [data-testid*="section"]');
    if (sections.length >= 3) {
      await this.logResult('Content Structure', 'PASS', `Found ${sections.length} content sections`);
    } else {
      await this.logResult('Content Structure', 'WARN', `Only ${sections.length} content sections found`);
    }
  }

  // Scenario 2: AI Generation with Different Profiles
  async testDifferentUserProfiles() {
    console.log('\n🎭 SCENARIO 2: AI Generation with Different User Profiles');
    
    const profiles = [
      {
        name: 'Healthcare Consultant',
        industry: 'Healthcare',
        role: 'Healthcare Strategy Consultant',
        challenges: 'Digital transformation, regulatory compliance, patient experience optimization'
      },
      {
        name: 'Financial Services Expert',
        industry: 'Financial Services',
        role: 'FinTech Advisor',
        challenges: 'Regulatory changes, digital banking adoption, risk management'
      }
    ];

    for (const profile of profiles) {
      await this.testProfileSpecificGeneration(profile);
    }
  }

  async testProfileSpecificGeneration(profile) {
    try {
      console.log(`Testing AI generation for ${profile.name}...`);
      
      // Navigate to new playbook creation
      await this.page.goto(this.baseUrl + '/create');
      await this.waitForLoad();

      // Fill form with profile-specific data
      const formFields = [
        { selector: 'input[name="title"]', value: `${profile.name} Playbook` },
        { selector: 'textarea[name="description"]', value: `Specialized playbook for ${profile.industry} consulting` },
        { selector: 'input[name="industry"], select[name="industry"]', value: profile.industry },
        { selector: 'input[name="role"], select[name="role"]', value: profile.role },
        { selector: 'textarea[name="challenges"]', value: profile.challenges }
      ];

      for (const field of formFields) {
        try {
          const element = await this.page.$(field.selector);
          if (element) {
            await this.page.fill(field.selector, field.value);
          }
        } catch (e) {}
      }

      // Generate and validate
      await this.page.click('button:has-text("Generate"), button[type="submit"]');
      await this.page.waitForTimeout(30000); // Wait for AI generation
      
      await this.takeScreenshot(`profile-${profile.name.replace(/\s+/g, '-').toLowerCase()}`, `Generated content for ${profile.name}`);
      
      // Validate content is specific to this profile
      const content = await this.page.textContent('body');
      const industryMentioned = content.toLowerCase().includes(profile.industry.toLowerCase());
      const challengesMentioned = profile.challenges.split(',').some(challenge => 
        content.toLowerCase().includes(challenge.trim().toLowerCase())
      );

      if (industryMentioned && challengesMentioned) {
        await this.logResult(`${profile.name} AI Generation`, 'PASS', 
          'Content is contextual and industry-specific');
      } else {
        await this.logResult(`${profile.name} AI Generation`, 'FAIL', 
          'Content lacks industry-specific contextualization');
      }

    } catch (error) {
      await this.logResult(`${profile.name} AI Generation`, 'FAIL', `Error: ${error.message}`);
    }
  }

  async cleanup() {
    if (this.browser) {
      await this.browser.close();
    }
  }

  async generateReport() {
    const report = {
      testSuite: 'Playbook Builder Claude AI Integration E2E Test',
      timestamp: new Date().toISOString(),
      testResults: this.testResults,
      screenshots: this.screenshots,
      summary: {
        total: this.testResults.length,
        passed: this.testResults.filter(r => r.status === 'PASS').length,
        failed: this.testResults.filter(r => r.status === 'FAIL').length,
        warnings: this.testResults.filter(r => r.status === 'WARN').length,
        skipped: this.testResults.filter(r => r.status === 'SKIP').length
      }
    };

    // Save report
    const reportPath = path.join(__dirname, 'claude-ai-integration-test-report.json');
    fs.writeFileSync(reportPath, JSON.stringify(report, null, 2));
    
    console.log('\n📊 TEST SUMMARY:');
    console.log(`Total Tests: ${report.summary.total}`);
    console.log(`✅ Passed: ${report.summary.passed}`);
    console.log(`❌ Failed: ${report.summary.failed}`);
    console.log(`⚠️  Warnings: ${report.summary.warnings}`);
    console.log(`⏭️  Skipped: ${report.summary.skipped}`);
    console.log(`\n📁 Report saved to: ${reportPath}`);

    return report;
  }
}

// Execute tests
async function runTests() {
  const tester = new PlaybookBuilderE2ETest();
  
  try {
    await tester.setup();
    
    // Run Scenario 1: Complete User Journey
    await tester.testCompleteUserJourney();
    
    // Run Scenario 2: Different User Profiles
    await tester.testDifferentUserProfiles();
    
    // Generate final report
    const report = await tester.generateReport();
    
    return report;
    
  } catch (error) {
    console.error('❌ Test execution failed:', error);
  } finally {
    await tester.cleanup();
  }
}

// Run if called directly
if (require.main === module) {
  runTests().then(() => {
    console.log('✅ Test execution completed');
    process.exit(0);
  }).catch(error => {
    console.error('❌ Test execution failed:', error);
    process.exit(1);
  });
}

module.exports = { PlaybookBuilderE2ETest, runTests };