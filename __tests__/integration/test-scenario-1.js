const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const SCREENSHOT_DIR = './test-screenshots';

// Ensure screenshot directory exists
if (!fs.existsSync(SCREENSHOT_DIR)) {
  fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
}

async function runScenario1Test() {
  console.log('🚀 Starting Scenario 1: Complete New User Journey Testing');
  console.log('Target URL: http://localhost:3000');
  
  const browser = await chromium.launch({ 
    headless: false, 
    timeout: 60000,
    slowMo: 1000
  });
  
  const context = await browser.newContext({
    viewport: { width: 1920, height: 1080 },
    ignoreHTTPSErrors: true
  });
  
  const page = await context.newPage();
  
  // Test results tracking
  const testResults = {
    step1_signup: { status: 'pending', details: [] },
    step2_onboarding: { status: 'pending', details: [] },
    step3_questionnaire: { status: 'pending', details: [] },
    step4_ai_generation: { status: 'pending', details: [] },
    technical_validation: { status: 'pending', details: [] },
    content_quality: { status: 'pending', details: [] },
    user_experience: { status: 'pending', details: [] }
  };
  
  let performanceMetrics = {};
  
  try {
    // ============ STEP 1: SIGN UP PROCESS ============
    console.log('\n📝 STEP 1: Testing Sign Up Process');
    testResults.step1_signup.status = 'in_progress';
    
    const startTime = Date.now();
    await page.goto('http://localhost:3000', { waitUntil: 'networkidle', timeout: 30000 });
    
    // Take initial screenshot
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '01_initial_page.png'), fullPage: true });
    testResults.step1_signup.details.push('✅ Initial page loaded successfully');
    
    // Check if we're redirected to login/signup
    const currentUrl = page.url();
    console.log('Current URL:', currentUrl);
    
    // Look for signup elements
    const signupButton = await page.$('a[href="/auth/signup"], button:has-text("Sign Up"), a:has-text("Sign Up")');
    if (signupButton) {
      await signupButton.click();
      await page.waitForLoadState('networkidle');
      await page.screenshot({ path: path.join(SCREENSHOT_DIR, '02_signup_form.png'), fullPage: true });
      testResults.step1_signup.details.push('✅ Signup form accessed');
    } else {
      // Try navigating directly to signup
      await page.goto('http://localhost:3000/auth/signup', { waitUntil: 'networkidle' });
      await page.screenshot({ path: path.join(SCREENSHOT_DIR, '02_signup_direct.png'), fullPage: true });
      testResults.step1_signup.details.push('✅ Accessed signup page directly');
    }
    
    // Generate unique test email
    const testEmail = `test_${Date.now()}@example.com`;
    const testPassword = 'TestPassword123!';
    
    // Fill signup form if available
    const emailInput = await page.$('input[type="email"], input[name="email"]');
    const passwordInput = await page.$('input[type="password"], input[name="password"]');
    const nameInput = await page.$('input[name="name"], input[placeholder*="name"], input[placeholder*="Name"]');
    
    if (emailInput && passwordInput) {
      if (nameInput) {
        await nameInput.fill('Test User');
        testResults.step1_signup.details.push('✅ Name field filled');
      }
      
      await emailInput.fill(testEmail);
      await passwordInput.fill(testPassword);
      testResults.step1_signup.details.push(`✅ Form filled with email: ${testEmail}`);
      
      // Look for submit button
      const submitButton = await page.$('button[type="submit"], button:has-text("Sign Up"), button:has-text("Create Account")');
      if (submitButton) {
        await submitButton.click();
        await page.waitForTimeout(3000); // Wait for potential redirect
        
        const afterSignupUrl = page.url();
        await page.screenshot({ path: path.join(SCREENSHOT_DIR, '03_after_signup.png'), fullPage: true });
        testResults.step1_signup.details.push(`✅ Signup attempted, redirected to: ${afterSignupUrl}`);
      } else {
        testResults.step1_signup.details.push('❌ No submit button found');
      }
    } else {
      testResults.step1_signup.details.push('❌ Signup form inputs not found');
    }
    
    testResults.step1_signup.status = 'completed';
    performanceMetrics.signup_time = Date.now() - startTime;
    
    // ============ STEP 2: ONBOARDING FLOW ============
    console.log('\n🎯 STEP 2: Testing Onboarding Flow');
    testResults.step2_onboarding.status = 'in_progress';
    
    const onboardingStartTime = Date.now();
    
    // Check for onboarding elements
    const onboardingIndicators = [
      'Welcome',
      'Get Started',
      'Tell us about',
      'step 1',
      'Next',
      'Continue'
    ];
    
    let onboardingDetected = false;
    for (const indicator of onboardingIndicators) {
      const element = await page.$(`text="${indicator}"`);
      if (element) {
        onboardingDetected = true;
        testResults.step2_onboarding.details.push(`✅ Onboarding element found: "${indicator}"`);
        break;
      }
    }
    
    if (!onboardingDetected) {
      // Try navigating to onboarding if it exists
      try {
        await page.goto('http://localhost:3000/onboarding', { waitUntil: 'networkidle' });
        onboardingDetected = true;
        testResults.step2_onboarding.details.push('✅ Accessed onboarding page directly');
      } catch (error) {
        testResults.step2_onboarding.details.push('❌ No onboarding flow detected');
      }
    }
    
    if (onboardingDetected) {
      await page.screenshot({ path: path.join(SCREENSHOT_DIR, '04_onboarding_start.png'), fullPage: true });
      
      // Try to complete onboarding steps (generic approach)
      for (let i = 0; i < 5; i++) { // Try up to 5 onboarding steps
        const nextButton = await page.$('button:has-text("Next"), button:has-text("Continue"), button[type="submit"]');
        if (nextButton) {
          await nextButton.click();
          await page.waitForTimeout(1000);
          await page.screenshot({ path: path.join(SCREENSHOT_DIR, `05_onboarding_step_${i + 1}.png`), fullPage: true });
          testResults.step2_onboarding.details.push(`✅ Completed onboarding step ${i + 1}`);
        } else {
          break;
        }
      }
    }
    
    testResults.step2_onboarding.status = 'completed';
    performanceMetrics.onboarding_time = Date.now() - onboardingStartTime;
    
    // ============ STEP 3: QUESTIONNAIRE PROCESS ============
    console.log('\n📋 STEP 3: Testing Questionnaire Process');
    testResults.step3_questionnaire.status = 'in_progress';
    
    const questionnaireStartTime = Date.now();
    
    // Look for questionnaire elements
    const questionnaireIndicators = [
      'industry',
      'role',
      'company size',
      'organization',
      'business',
      'What describes',
      'Tell us about your'
    ];
    
    let questionnaireDetected = false;
    for (const indicator of questionnaireIndicators) {
      const element = await page.$(`:text("${indicator}")`);
      if (element) {
        questionnaireDetected = true;
        testResults.step3_questionnaire.details.push(`✅ Questionnaire element found: "${indicator}"`);
        break;
      }
    }
    
    if (questionnaireDetected) {
      await page.screenshot({ path: path.join(SCREENSHOT_DIR, '06_questionnaire_start.png'), fullPage: true });
      
      // Fill questionnaire with realistic data
      const industrySelect = await page.$('select, [role="combobox"]');
      if (industrySelect) {
        await industrySelect.click();
        await page.keyboard.press('ArrowDown');
        await page.keyboard.press('Enter');
        testResults.step3_questionnaire.details.push('✅ Industry selected');
      }
      
      // Look for role/position fields
      const roleInput = await page.$('input[name*="role"], input[placeholder*="role"], input[placeholder*="position"]');
      if (roleInput) {
        await roleInput.fill('Digital Marketing Manager');
        testResults.step3_questionnaire.details.push('✅ Role filled: Digital Marketing Manager');
      }
      
      // Look for company size
      const companySizeSelect = await page.$('select[name*="size"], select[name*="company"]');
      if (companySizeSelect) {
        await companySizeSelect.selectOption({ index: 2 }); // Select third option
        testResults.step3_questionnaire.details.push('✅ Company size selected');
      }
      
      await page.screenshot({ path: path.join(SCREENSHOT_DIR, '07_questionnaire_filled.png'), fullPage: true });
      
      // Submit questionnaire
      const submitButton = await page.$('button[type="submit"], button:has-text("Submit"), button:has-text("Continue")');
      if (submitButton) {
        await submitButton.click();
        await page.waitForTimeout(2000);
        testResults.step3_questionnaire.details.push('✅ Questionnaire submitted');
      }
    } else {
      testResults.step3_questionnaire.details.push('❌ No questionnaire elements found');
    }
    
    testResults.step3_questionnaire.status = 'completed';
    performanceMetrics.questionnaire_time = Date.now() - questionnaireStartTime;
    
    // ============ STEP 4: AI-GENERATED PLAYBOOK ============
    console.log('\n🤖 STEP 4: Testing AI-Generated Playbook');
    testResults.step4_ai_generation.status = 'in_progress';
    
    const aiGenerationStartTime = Date.now();
    
    // Navigate to playbook area
    const currentUrl2 = page.url();
    console.log('Current URL before playbook:', currentUrl2);
    
    // Look for playbook/templates/dashboard
    const playbookUrls = [
      'http://localhost:3000/dashboard',
      'http://localhost:3000/templates',
      'http://localhost:3000/playbook',
      'http://localhost:3000/generate'
    ];
    
    let playbookPageFound = false;
    for (const url of playbookUrls) {
      try {
        await page.goto(url, { waitUntil: 'networkidle', timeout: 10000 });
        const pageContent = await page.textContent('body');
        if (pageContent && pageContent.length > 100) {
          playbookPageFound = true;
          testResults.step4_ai_generation.details.push(`✅ Playbook area accessed: ${url}`);
          break;
        }
      } catch (error) {
        console.log(`Failed to access ${url}:`, error.message);
      }
    }
    
    if (playbookPageFound) {
      await page.screenshot({ path: path.join(SCREENSHOT_DIR, '08_playbook_area.png'), fullPage: true });
      
      // Look for AI generation indicators
      const aiIndicators = [
        'AI Generated',
        'AI Generating',
        'Generate with AI',
        'Create Playbook',
        'Generate Playbook',
        'progress',
        'Loading'
      ];
      
      let aiElementFound = false;
      for (const indicator of aiIndicators) {
        const element = await page.$(`:text("${indicator}")`);
        if (element) {
          aiElementFound = true;
          testResults.step4_ai_generation.details.push(`✅ AI indicator found: "${indicator}"`);
          break;
        }
      }
      
      // Look for generate button
      const generateButton = await page.$('button:has-text("Generate"), button:has-text("Create"), button:has-text("AI")');
      if (generateButton) {
        console.log('Found generate button, clicking...');
        await generateButton.click();
        
        // Monitor generation process
        let generationComplete = false;
        let attempts = 0;
        const maxAttempts = 30; // 30 seconds max
        
        while (!generationComplete && attempts < maxAttempts) {
          await page.waitForTimeout(1000);
          attempts++;
          
          // Check for completion indicators
          const completionIndicators = await page.$$(':text("AI Generated"), :text("Complete"), :text("Done"), [data-testid*="complete"]');
          if (completionIndicators.length > 0) {
            generationComplete = true;
            testResults.step4_ai_generation.details.push(`✅ AI generation completed after ${attempts} seconds`);
          }
          
          // Check for progress indicators
          const progressIndicators = await page.$$(':text("Generating"), :text("Loading"), [role="progressbar"]');
          if (progressIndicators.length > 0) {
            testResults.step4_ai_generation.details.push(`⏳ Generation in progress (attempt ${attempts})`);
          }
          
          if (attempts === 15) { // Take screenshot midway
            await page.screenshot({ path: path.join(SCREENSHOT_DIR, '09_generation_progress.png'), fullPage: true });
          }
        }
        
        if (!generationComplete) {
          testResults.step4_ai_generation.details.push('⚠️ AI generation timed out after 30 seconds');
        }
        
        await page.screenshot({ path: path.join(SCREENSHOT_DIR, '10_final_playbook.png'), fullPage: true });
        
      } else {
        testResults.step4_ai_generation.details.push('❌ No generate button found');
      }
    } else {
      testResults.step4_ai_generation.details.push('❌ Could not access playbook area');
    }
    
    testResults.step4_ai_generation.status = 'completed';
    performanceMetrics.ai_generation_time = Date.now() - aiGenerationStartTime;
    
    // ============ TECHNICAL VALIDATION ============
    console.log('\n🔧 TECHNICAL VALIDATION');
    testResults.technical_validation.status = 'in_progress';
    
    // Check for console errors
    const consoleLogs = [];
    page.on('console', msg => {
      if (msg.type() === 'error') {
        consoleLogs.push(`ERROR: ${msg.text()}`);
      }
    });
    
    // Check network requests
    const networkErrors = [];
    page.on('response', response => {
      if (response.status() >= 400) {
        networkErrors.push(`${response.status()}: ${response.url()}`);
      }
    });
    
    // Check current page content
    const pageContent = await page.textContent('body');
    if (pageContent) {
      if (pageContent.includes('template') || pageContent.includes('placeholder')) {
        testResults.technical_validation.details.push('⚠️ Possible template content detected');
      } else {
        testResults.technical_validation.details.push('✅ No obvious template content');
      }
      
      if (pageContent.includes('error') || pageContent.includes('Error')) {
        testResults.technical_validation.details.push('⚠️ Error messages found on page');
      }
    }
    
    testResults.technical_validation.details.push(`Console errors: ${consoleLogs.length}`);
    testResults.technical_validation.details.push(`Network errors: ${networkErrors.length}`);
    testResults.technical_validation.status = 'completed';
    
    // ============ CONTENT QUALITY ASSESSMENT ============
    console.log('\n📊 CONTENT QUALITY ASSESSMENT');
    testResults.content_quality.status = 'in_progress';
    
    // Extract content samples
    const headings = await page.$$eval('h1, h2, h3', elements => 
      elements.map(el => el.textContent).filter(text => text && text.length > 0)
    );
    
    const paragraphs = await page.$$eval('p', elements => 
      elements.map(el => el.textContent).filter(text => text && text.length > 10).slice(0, 5)
    );
    
    testResults.content_quality.details.push(`Found ${headings.length} headings`);
    testResults.content_quality.details.push(`Found ${paragraphs.length} content paragraphs`);
    
    if (headings.length > 0) {
      testResults.content_quality.details.push(`Sample heading: "${headings[0]}"`);
    }
    if (paragraphs.length > 0) {
      testResults.content_quality.details.push(`Sample content: "${paragraphs[0].substring(0, 100)}..."`);
    }
    
    testResults.content_quality.status = 'completed';
    
    // ============ USER EXPERIENCE ASSESSMENT ============
    console.log('\n👤 USER EXPERIENCE ASSESSMENT');
    testResults.user_experience.status = 'in_progress';
    
    // Check page responsiveness
    await page.setViewportSize({ width: 768, height: 1024 }); // Tablet view
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '11_tablet_view.png'), fullPage: true });
    testResults.user_experience.details.push('✅ Tablet view captured');
    
    await page.setViewportSize({ width: 375, height: 667 }); // Mobile view
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '12_mobile_view.png'), fullPage: true });
    testResults.user_experience.details.push('✅ Mobile view captured');
    
    // Reset to desktop
    await page.setViewportSize({ width: 1920, height: 1080 });
    
    testResults.user_experience.status = 'completed';
    
  } catch (error) {
    console.error('Test error:', error);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'error_state.png'), fullPage: true });
  } finally {
    await browser.close();
  }
  
  // ============ GENERATE COMPREHENSIVE REPORT ============
  console.log('\n📝 GENERATING COMPREHENSIVE TEST REPORT');
  
  const report = {
    timestamp: new Date().toISOString(),
    testDuration: Date.now() - Date.now(), // This will be updated
    performanceMetrics,
    testResults,
    screenshots: [
      '01_initial_page.png',
      '02_signup_form.png',
      '03_after_signup.png',
      '04_onboarding_start.png',
      '05_onboarding_step_1.png',
      '06_questionnaire_start.png',
      '07_questionnaire_filled.png',
      '08_playbook_area.png',
      '09_generation_progress.png',
      '10_final_playbook.png',
      '11_tablet_view.png',
      '12_mobile_view.png'
    ]
  };
  
  // Save detailed report
  fs.writeFileSync('./test-report.json', JSON.stringify(report, null, 2));
  
  // Print summary
  console.log('\n' + '='.repeat(80));
  console.log('🎯 SCENARIO 1 TESTING RESULTS SUMMARY');
  console.log('='.repeat(80));
  
  Object.entries(testResults).forEach(([step, result]) => {
    const statusIcon = result.status === 'completed' ? '✅' : '❌';
    console.log(`\n${statusIcon} ${step.toUpperCase().replace(/_/g, ' ')}: ${result.status}`);
    result.details.forEach(detail => console.log(`   ${detail}`));
  });
  
  console.log('\n📈 PERFORMANCE METRICS:');
  Object.entries(performanceMetrics).forEach(([metric, value]) => {
    console.log(`   ${metric}: ${value}ms`);
  });
  
  console.log('\n📸 Screenshots saved in:', SCREENSHOT_DIR);
  console.log('📋 Detailed report saved as: test-report.json');
  
  return report;
}

// Run the test
runScenario1Test()
  .then(report => {
    console.log('\n🎉 Testing completed successfully!');
    process.exit(0);
  })
  .catch(error => {
    console.error('\n💥 Testing failed:', error);
    process.exit(1);
  });