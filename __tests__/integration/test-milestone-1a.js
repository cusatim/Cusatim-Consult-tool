const { chromium } = require('playwright');

async function testMilestone1A() {
  console.log('🚀 Starting MILESTONE 1A Testing...\n');
  
  const browser = await chromium.launch({ headless: false });
  const context = await browser.newContext();
  const page = await context.newPage();
  
  // Enable console logging to catch any errors
  page.on('console', msg => {
    if (msg.type() === 'error') {
      console.log(`❌ Console Error: ${msg.text()}`);
    }
  });
  
  try {
    console.log('===== STEP 1: Basic Application Functionality =====');
    
    // Test 1.1: Navigate to localhost:3000
    console.log('📍 Navigating to http://localhost:3000...');
    const startTime = Date.now();
    await page.goto('http://localhost:3000');
    const loadTime = Date.now() - startTime;
    console.log(`✅ Page loaded in ${loadTime}ms`);
    
    // Take screenshot of initial page
    await page.screenshot({ path: '/Users/ronjohnson/Desktop/Playbook Builder/Consulting-Doc-Tool/test-results/01-initial-load.png' });
    
    // Test 1.2: Check page title
    const title = await page.title();
    console.log(`📄 Page title: ${title}`);
    
    // Test 1.3: Check for critical elements
    console.log('🔍 Checking for critical page elements...');
    
    // Look for sign in/up buttons
    const signUpButton = await page.locator('text="Sign Up"').first();
    const signInButton = await page.locator('text="Sign In"').first();
    
    if (await signUpButton.isVisible() || await signInButton.isVisible()) {
      console.log('✅ Authentication buttons found');
    } else {
      console.log('⚠️  Authentication buttons not immediately visible - checking for other patterns');
      
      // Check for alternative authentication patterns
      const authElements = await page.locator('button, a').filter({
        hasText: /sign|auth|login|register/i
      }).count();
      console.log(`Found ${authElements} authentication-related elements`);
    }
    
    console.log('\n===== STEP 2: Sign Up Flow Testing =====');
    
    // Test 2.1: Find and click sign up
    console.log('📝 Testing sign up flow...');
    
    // Try multiple strategies to find sign up
    let signUpFound = false;
    const signUpSelectors = [
      'text="Sign Up"',
      'text="Sign up"',
      'text="Register"',
      'button:has-text("Sign")',
      'a:has-text("Sign")',
      '[href*="signup"]',
      '[href*="register"]'
    ];
    
    for (const selector of signUpSelectors) {
      try {
        const element = await page.locator(selector).first();
        if (await element.isVisible()) {
          console.log(`✅ Found sign up element: ${selector}`);
          await element.click();
          signUpFound = true;
          break;
        }
      } catch (e) {
        // Continue to next selector
      }
    }
    
    if (!signUpFound) {
      console.log('⚠️  Direct sign up not found, checking current page state...');
      await page.screenshot({ path: '/Users/ronjohnson/Desktop/Playbook Builder/Consulting-Doc-Tool/test-results/02-no-signup-found.png' });
    }
    
    // Wait a moment for any navigation
    await page.waitForTimeout(2000);
    
    // Test 2.2: Fill sign up form (if present)
    const currentUrl = page.url();
    console.log(`Current URL: ${currentUrl}`);
    
    // Look for form fields
    const emailField = await page.locator('input[type="email"], input[name*="email"], input[placeholder*="email"]').first();
    const nameField = await page.locator('input[name*="name"], input[placeholder*="name"]').first();
    const passwordField = await page.locator('input[type="password"]').first();
    
    if (await emailField.isVisible()) {
      console.log('✅ Email field found');
      const testEmail = `test-${Date.now()}@example.com`;
      await emailField.fill(testEmail);
      console.log(`📧 Filled email: ${testEmail}`);
    }
    
    if (await nameField.isVisible()) {
      console.log('✅ Name field found');
      await nameField.fill('Test User');
    }
    
    if (await passwordField.isVisible()) {
      console.log('✅ Password field found');
      await passwordField.fill('TestPassword123!');
    }
    
    // Look for submit button
    const submitSelectors = [
      'button[type="submit"]',
      'button:has-text("Sign Up")',
      'button:has-text("Register")',
      'button:has-text("Create")',
      'input[type="submit"]'
    ];
    
    let submitButton = null;
    for (const selector of submitSelectors) {
      try {
        const element = await page.locator(selector).first();
        if (await element.isVisible()) {
          submitButton = element;
          break;
        }
      } catch (e) {
        // Continue
      }
    }
    
    if (submitButton) {
      console.log('✅ Submit button found, attempting submission...');
      await submitButton.click();
      await page.waitForTimeout(3000); // Wait for processing
    }
    
    console.log('\n===== STEP 3: Onboarding Flow Testing =====');
    
    // Check current page after potential sign up
    const afterSignUpUrl = page.url();
    console.log(`URL after sign up attempt: ${afterSignUpUrl}`);
    
    await page.screenshot({ path: '/Users/ronjohnson/Desktop/Playbook Builder/Consulting-Doc-Tool/test-results/03-after-signup.png' });
    
    // Look for onboarding elements
    const onboardingIndicators = [
      'text="Industry"',
      'text="Role"',
      'text="Organization Size"',
      'text="Tech Level"',
      'text="Step 1"',
      'text="Welcome"',
      'text="Let\'s get started"'
    ];
    
    let onboardingFound = false;
    for (const indicator of onboardingIndicators) {
      try {
        const element = await page.locator(indicator).first();
        if (await element.isVisible()) {
          console.log(`✅ Onboarding detected: ${indicator}`);
          onboardingFound = true;
          break;
        }
      } catch (e) {
        // Continue
      }
    }
    
    if (onboardingFound) {
      console.log('🎯 Testing onboarding steps...');
      
      // Step 1: Industry selection
      await page.screenshot({ path: '/Users/ronjohnson/Desktop/Playbook Builder/Consulting-Doc-Tool/test-results/04-onboarding-step1.png' });
      
      // Look for industry options
      const industryOptions = await page.locator('button, input, select').filter({
        hasText: /consulting|technology|healthcare|finance|non-profit/i
      });
      
      if (await industryOptions.count() > 0) {
        console.log('✅ Industry options found');
        await industryOptions.first().click();
        await page.waitForTimeout(1000);
      }
      
      // Look for next button
      const nextButton = await page.locator('button:has-text("Next"), button:has-text("Continue")').first();
      if (await nextButton.isVisible()) {
        await nextButton.click();
        await page.waitForTimeout(2000);
      }
      
      // Continue through remaining steps
      for (let step = 2; step <= 4; step++) {
        console.log(`🔄 Processing onboarding step ${step}...`);
        await page.screenshot({ 
          path: `/Users/ronjohnson/Desktop/Playbook Builder/Consulting-Doc-Tool/test-results/04-onboarding-step${step}.png` 
        });
        
        // Try to find and select options
        const options = await page.locator('button, input[type="radio"], select option').first();
        if (await options.isVisible()) {
          await options.click();
          await page.waitForTimeout(500);
        }
        
        // Click next/continue
        const continueBtn = await page.locator('button:has-text("Next"), button:has-text("Continue"), button:has-text("Complete")').first();
        if (await continueBtn.isVisible()) {
          await continueBtn.click();
          await page.waitForTimeout(2000);
        }
      }
    }
    
    console.log('\n===== STEP 4: Dashboard Access Testing =====');
    
    // Check if we reached dashboard
    const finalUrl = page.url();
    console.log(`Final URL: ${finalUrl}`);
    
    const isDashboard = finalUrl.includes('dashboard') || 
                       await page.locator('text="Dashboard"').first().isVisible() ||
                       await page.locator('text="Welcome"').first().isVisible();
    
    if (isDashboard) {
      console.log('✅ Dashboard reached successfully');
      await page.screenshot({ path: '/Users/ronjohnson/Desktop/Playbook Builder/Consulting-Doc-Tool/test-results/05-dashboard.png' });
      
      // Check for personalized recommendations
      const recommendations = await page.locator('text="Recommended", text="Templates", text="Suggestions"').count();
      console.log(`Found ${recommendations} recommendation-related elements`);
    } else {
      console.log('⚠️  Dashboard not clearly identified, capturing current state');
      await page.screenshot({ path: '/Users/ronjohnson/Desktop/Playbook Builder/Consulting-Doc-Tool/test-results/05-final-state.png' });
    }
    
    console.log('\n===== STEP 5: Navigation Testing =====');
    
    // Test main navigation links
    const navLinks = await page.locator('nav a, header a, [role="navigation"] a').all();
    console.log(`Found ${navLinks.length} navigation links`);
    
    for (let i = 0; i < Math.min(navLinks.length, 5); i++) {
      try {
        const link = navLinks[i];
        const linkText = await link.textContent();
        const href = await link.getAttribute('href');
        
        if (href && !href.startsWith('#') && !href.startsWith('mailto:')) {
          console.log(`🔗 Testing navigation to: ${linkText} (${href})`);
          await link.click();
          await page.waitForTimeout(1500);
          
          const newUrl = page.url();
          console.log(`   Navigated to: ${newUrl}`);
          
          // Go back to dashboard/main page
          await page.goBack();
          await page.waitForTimeout(1000);
        }
      } catch (e) {
        console.log(`⚠️  Navigation test failed: ${e.message}`);
      }
    }
    
    console.log('\n===== Performance Check =====');
    
    // Measure dashboard load time
    const perfStart = Date.now();
    await page.reload();
    await page.waitForLoadState('networkidle');
    const perfEnd = Date.now();
    
    console.log(`⚡ Dashboard reload time: ${perfEnd - perfStart}ms`);
    
    if (perfEnd - perfStart < 2000) {
      console.log('✅ Performance: Dashboard loads in < 2 seconds');
    } else {
      console.log('⚠️  Performance: Dashboard load time exceeds 2 seconds');
    }
    
  } catch (error) {
    console.log(`❌ Test error: ${error.message}`);
    await page.screenshot({ path: '/Users/ronjohnson/Desktop/Playbook Builder/Consulting-Doc-Tool/test-results/error.png' });
  } finally {
    await browser.close();
  }
  
  console.log('\n🏁 MILESTONE 1A Testing Complete!');
  console.log('📸 Screenshots saved to test-results folder');
  console.log('\nNext: Database schema verification...');
}

testMilestone1A();