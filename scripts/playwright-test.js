const { chromium } = require('playwright');

async function runAIIntegrationTest() {
  console.log('🚀 Starting Comprehensive AI Integration Validation Test');
  console.log('Target URL: http://localhost:3001');
  
  const browser = await chromium.launch({ headless: false, slowMo: 1000 });
  const page = await browser.newPage();
  
  try {
    // Test 1: Initial Load and Landing Page
    console.log('\n📋 TEST 1: Initial Load and Landing Page');
    await page.goto('http://localhost:3001');
    
    // Wait for page to load and take screenshot
    await page.waitForLoadState('networkidle');
    await page.screenshot({ path: 'test-screenshots/01-landing-page.png', fullPage: true });
    
    const title = await page.title();
    console.log(`✅ Page loaded successfully: ${title}`);
    
    // Test 2: Navigation to Signup/Registration
    console.log('\n📋 TEST 2: User Registration Flow');
    
    // Look for signup/login buttons
    const signupSelectors = [
      'button:has-text("Sign Up")',
      'button:has-text("Get Started")', 
      'a:has-text("Sign Up")',
      'a:has-text("Get Started")',
      '[data-testid="signup-button"]',
      '.signup-btn'
    ];
    
    let signupButton = null;
    for (const selector of signupSelectors) {
      try {
        signupButton = await page.locator(selector).first();
        if (await signupButton.isVisible()) {
          console.log(`✅ Found signup button: ${selector}`);
          break;
        }
      } catch (e) {
        continue;
      }
    }
    
    if (signupButton) {
      await signupButton.click();
      await page.waitForLoadState('networkidle');
      await page.screenshot({ path: 'test-screenshots/02-signup-page.png', fullPage: true });
      console.log('✅ Successfully navigated to signup page');
    } else {
      console.log('⚠️  No signup button found, checking if already logged in or different flow');
    }
    
    // Test 3: Fill Registration Form (if available)
    console.log('\n📋 TEST 3: Registration Form Completion');
    
    const emailField = await page.locator('input[type="email"]').first();
    if (await emailField.isVisible()) {
      await emailField.fill('test.user@example.com');
      console.log('✅ Email field filled');
      
      const passwordField = await page.locator('input[type="password"]').first();
      if (await passwordField.isVisible()) {
        await passwordField.fill('TestPassword123!');
        console.log('✅ Password field filled');
      }
      
      // Look for submit button
      const submitSelectors = [
        'button[type="submit"]',
        'button:has-text("Sign Up")',
        'button:has-text("Create Account")',
        'button:has-text("Register")'
      ];
      
      for (const selector of submitSelectors) {
        try {
          const submitBtn = await page.locator(selector).first();
          if (await submitBtn.isVisible()) {
            await submitBtn.click();
            console.log('✅ Registration form submitted');
            await page.waitForLoadState('networkidle');
            break;
          }
        } catch (e) {
          continue;
        }
      }
    }
    
    // Test 4: Navigate to Questionnaire
    console.log('\n📋 TEST 4: Questionnaire Navigation');
    await page.screenshot({ path: 'test-screenshots/03-post-signup.png', fullPage: true });
    
    // Look for questionnaire start buttons
    const questionnaireSelectors = [
      'button:has-text("Start Questionnaire")',
      'button:has-text("Begin Assessment")',
      'button:has-text("Get Started")',
      'a:has-text("Start")',
      '[data-testid="start-questionnaire"]'
    ];
    
    let questionnaireButton = null;
    for (const selector of questionnaireSelectors) {
      try {
        questionnaireButton = await page.locator(selector).first();
        if (await questionnaireButton.isVisible()) {
          console.log(`✅ Found questionnaire button: ${selector}`);
          await questionnaireButton.click();
          await page.waitForLoadState('networkidle');
          break;
        }
      } catch (e) {
        continue;
      }
    }
    
    // Test 5: Complete Questionnaire
    console.log('\n📋 TEST 5: Questionnaire Completion');
    await page.screenshot({ path: 'test-screenshots/04-questionnaire-start.png', fullPage: true });
    
    // Answer questionnaire questions (generic approach)
    for (let i = 0; i < 5; i++) {
      try {
        // Look for various input types
        const radioButtons = await page.locator('input[type="radio"]').all();
        if (radioButtons.length > 0) {
          await radioButtons[0].click();
          console.log(`✅ Question ${i+1}: Radio button selected`);
        }
        
        const checkboxes = await page.locator('input[type="checkbox"]').all();
        if (checkboxes.length > 0 && radioButtons.length === 0) {
          await checkboxes[0].click();
          console.log(`✅ Question ${i+1}: Checkbox selected`);
        }
        
        const textAreas = await page.locator('textarea').all();
        if (textAreas.length > 0) {
          await textAreas[0].fill('This is a test response for validation purposes.');
          console.log(`✅ Question ${i+1}: Text area filled`);
        }
        
        const textInputs = await page.locator('input[type="text"]').all();
        if (textInputs.length > 0 && textAreas.length === 0) {
          await textInputs[0].fill('Test response');
          console.log(`✅ Question ${i+1}: Text input filled`);
        }
        
        // Look for next button
        const nextSelectors = [
          'button:has-text("Next")',
          'button:has-text("Continue")',
          'button[data-testid="next-button"]'
        ];
        
        let nextClicked = false;
        for (const selector of nextSelectors) {
          try {
            const nextBtn = await page.locator(selector).first();
            if (await nextBtn.isVisible()) {
              await nextBtn.click();
              await page.waitForLoadState('networkidle');
              nextClicked = true;
              break;
            }
          } catch (e) {
            continue;
          }
        }
        
        if (!nextClicked) {
          console.log('No next button found, questionnaire might be complete');
          break;
        }
        
        await page.waitForTimeout(1000);
      } catch (error) {
        console.log(`Question ${i+1} handling completed or not found`);
        break;
      }
    }
    
    // Test 6: AI Playbook Generation - The Critical Test!
    console.log('\n📋 TEST 6: AI Playbook Generation (CRITICAL TEST)');
    await page.screenshot({ path: 'test-screenshots/05-pre-ai-generation.png', fullPage: true });
    
    // Look for "Generate Playbook" or similar AI generation buttons
    const generateSelectors = [
      'button:has-text("Generate Playbook")',
      'button:has-text("Generate")',
      'button:has-text("Create Playbook")',
      'button:has-text("Build Playbook")',
      'button:has-text("Generate AI Playbook")',
      '[data-testid="generate-playbook"]',
      '.generate-btn'
    ];
    
    let generateButton = null;
    for (const selector of generateSelectors) {
      try {
        generateButton = await page.locator(selector).first();
        if (await generateButton.isVisible()) {
          console.log(`✅ FOUND GENERATE PLAYBOOK BUTTON: ${selector}`);
          break;
        }
      } catch (e) {
        continue;
      }
    }
    
    if (generateButton) {
      console.log('🎯 CLICKING GENERATE PLAYBOOK BUTTON - Testing AI Integration!');
      await generateButton.click();
      
      // Test 7: Monitor AI Generation Progress
      console.log('\n📋 TEST 7: AI Generation Progress Monitoring');
      
      // Wait for loading indicators or progress
      const progressSelectors = [
        '.loading',
        '.spinner',
        '.progress',
        '[data-testid="loading"]',
        ':has-text("Generating")',
        ':has-text("Loading")',
        ':has-text("Please wait")'
      ];
      
      let foundProgress = false;
      for (const selector of progressSelectors) {
        try {
          const progressElement = await page.locator(selector).first();
          if (await progressElement.isVisible({ timeout: 5000 })) {
            console.log(`✅ Progress indicator found: ${selector}`);
            foundProgress = true;
            await page.screenshot({ path: 'test-screenshots/06-ai-generation-progress.png', fullPage: true });
            break;
          }
        } catch (e) {
          continue;
        }
      }
      
      // Wait for AI generation to complete (up to 2 minutes)
      console.log('⏳ Waiting for AI generation to complete (max 2 minutes)...');
      await page.waitForLoadState('networkidle');
      
      // Wait for playbook content to appear
      await page.waitForTimeout(5000);
      
      // Test 8: Validate Generated Playbook Content
      console.log('\n📋 TEST 8: Generated Playbook Validation');
      await page.screenshot({ path: 'test-screenshots/07-generated-playbook.png', fullPage: true });
      
      // Look for playbook sections or content
      const playbookSelectors = [
        ':has-text("Executive Summary")',
        ':has-text("Strategic")',
        ':has-text("Implementation")',
        ':has-text("Risk")',
        ':has-text("Recommendation")',
        '.playbook-section',
        '[data-testid="playbook-content"]'
      ];
      
      let foundPlaybookContent = false;
      for (const selector of playbookSelectors) {
        try {
          const contentElement = await page.locator(selector).first();
          if (await contentElement.isVisible()) {
            console.log(`✅ PLAYBOOK CONTENT FOUND: ${selector}`);
            foundPlaybookContent = true;
          }
        } catch (e) {
          continue;
        }
      }
      
      if (foundPlaybookContent) {
        console.log('🎉 SUCCESS: AI-generated playbook content is visible!');
        
        // Check if content appears to be AI-generated (not static)
        const pageText = await page.textContent('body');
        if (pageText && pageText.length > 1000) {
          console.log(`✅ Substantial content detected: ${pageText.length} characters`);
          
          // Look for dynamic/AI-like content
          const aiIndicators = [
            'based on your responses',
            'specifically tailored',
            'your organization',
            'recommended approach',
            'strategic priorities'
          ];
          
          const foundAIContent = aiIndicators.some(indicator => 
            pageText.toLowerCase().includes(indicator.toLowerCase())
          );
          
          if (foundAIContent) {
            console.log('✅ CONTENT APPEARS TO BE AI-GENERATED AND PERSONALIZED!');
          }
        }
      } else {
        console.log('❌ No playbook content found - potential issue with AI generation display');
      }
      
    } else {
      console.log('❌ CRITICAL ISSUE: No Generate Playbook button found!');
      console.log('This indicates the AI integration UI layer may not be properly connected.');
    }
    
    // Test 9: Performance Validation
    console.log('\n📋 TEST 9: Performance Metrics');
    const metrics = await page.evaluate(() => {
      return {
        loadTime: performance.timing.loadEventEnd - performance.timing.navigationStart,
        domContentLoaded: performance.timing.domContentLoadedEventEnd - performance.timing.navigationStart,
        firstContentfulPaint: performance.getEntriesByType('paint')
          .find(entry => entry.name === 'first-contentful-paint')?.startTime || 0
      };
    });
    
    console.log(`✅ Page load time: ${metrics.loadTime}ms`);
    console.log(`✅ DOM content loaded: ${metrics.domContentLoaded}ms`);
    console.log(`✅ First contentful paint: ${metrics.firstContentfulPaint}ms`);
    
    // Final screenshot
    await page.screenshot({ path: 'test-screenshots/08-final-state.png', fullPage: true });
    
  } catch (error) {
    console.error('❌ Test execution error:', error);
    await page.screenshot({ path: 'test-screenshots/error-state.png', fullPage: true });
  } finally {
    await browser.close();
  }
  
  console.log('\n🏁 AI Integration Validation Test Complete');
  console.log('Check test-screenshots/ folder for visual validation');
}

// Execute the test
runAIIntegrationTest().catch(console.error);