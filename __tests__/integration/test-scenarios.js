const { chromium } = require('playwright');

async function testDashboardExperience() {
  console.log('=== SCENARIO 2: Dashboard Experience Testing ===');
  
  const browser = await chromium.launch({ headless: false, slowMo: 1000 });
  const context = await browser.newContext({
    viewport: { width: 1920, height: 1080 }
  });
  const page = await context.newPage();
  
  // Enable network monitoring
  const networkRequests = [];
  page.on('request', request => {
    networkRequests.push({
      url: request.url(),
      method: request.method(),
      timestamp: new Date().toISOString()
    });
  });
  
  page.on('response', response => {
    console.log(`Response: ${response.status()} ${response.url()}`);
  });
  
  try {
    console.log('Step 1: Navigate to localhost:3000...');
    await page.goto('http://localhost:3000', { waitUntil: 'networkidle' });
    
    console.log('Step 2: Take initial screenshot...');
    await page.screenshot({ 
      path: '/Users/ronjohnson/Desktop/Playbook Builder/Consulting-Doc-Tool/test-results/01-initial-landing.png',
      fullPage: true 
    });
    
    // Check for redirects to dashboard
    const currentUrl = page.url();
    console.log(`Current URL: ${currentUrl}`);
    
    if (currentUrl.includes('/dashboard')) {
      console.log('✓ Redirected to dashboard - user is logged in');
      
      console.log('Step 3: Monitor dashboard loading states...');
      await page.waitForTimeout(2000);
      
      // Look for loading states
      const loadingSpinners = await page.$$('div[class*="loading"], div[class*="spinner"], div[class*="skeleton"]');
      console.log(`Loading indicators found: ${loadingSpinners.length}`);
      
      // Check for dashboard stats
      console.log('Step 4: Check dashboard metrics...');
      await page.screenshot({ 
        path: '/Users/ronjohnson/Desktop/Playbook Builder/Consulting-Doc-Tool/test-results/02-dashboard-loaded.png',
        fullPage: true 
      });
      
      // Look for specific metrics
      const metrics = await page.$$eval('*', elements => {
        const metricsData = [];
        elements.forEach(el => {
          const text = el.textContent;
          if (text && (
            text.includes('17+') || 
            text.includes('<15min') || 
            text.includes('Your first') ||
            text.match(/\d+.*documents?/i) ||
            text.match(/\d+.*minutes?/i) ||
            text.match(/progress/i)
          )) {
            metricsData.push({
              text: text.trim(),
              tagName: el.tagName,
              className: el.className
            });
          }
        });
        return metricsData;
      });
      
      console.log('Dashboard metrics found:', metrics);
      
      // Check network requests for API calls
      const apiCalls = networkRequests.filter(req => 
        req.url.includes('/api/dashboard') || 
        req.url.includes('/api/stats') ||
        req.url.includes('claude') ||
        req.url.includes('anthropic')
      );
      
      console.log('Dashboard API calls:', apiCalls);
      
    } else if (currentUrl.includes('/auth/signin') || currentUrl.includes('/auth/signup')) {
      console.log('User not logged in - need to authenticate first');
      
      // Try to sign up/sign in to access dashboard
      if (currentUrl.includes('/auth/signin')) {
        console.log('Step 3: Fill in sign-in form...');
        await page.fill('input[type="email"]', 'test@example.com');
        await page.fill('input[type="password"]', 'testpassword');
        await page.click('button[type="submit"]');
        await page.waitForNavigation({ timeout: 10000 });
      }
    }
    
    // Test AI generation features
    console.log('\n=== SCENARIO 3: AI Quality Check Testing ===');
    
    // Look for templates or generation buttons
    console.log('Step 5: Look for AI generation features...');
    
    const aiButtons = await page.$$eval('*', elements => {
      const buttons = [];
      elements.forEach(el => {
        const text = el.textContent;
        if (text && (
          text.toLowerCase().includes('generate') ||
          text.toLowerCase().includes('ai ') ||
          text.toLowerCase().includes('create') ||
          text.toLowerCase().includes('claude')
        )) {
          buttons.push({
            text: text.trim(),
            tagName: el.tagName,
            className: el.className,
            disabled: el.disabled
          });
        }
      });
      return buttons;
    });
    
    console.log('AI-related buttons/features found:', aiButtons);
    
    // Try to navigate to templates
    try {
      await page.goto('http://localhost:3000/templates', { timeout: 10000 });
      console.log('Step 6: Navigate to templates page...');
      
      await page.screenshot({ 
        path: '/Users/ronjohnson/Desktop/Playbook Builder/Consulting-Doc-Tool/test-results/03-templates-page.png',
        fullPage: true 
      });
      
      // Look for template generation
      const templateFeatures = await page.$$eval('*', elements => {
        const features = [];
        elements.forEach(el => {
          const text = el.textContent;
          if (text && (
            text.toLowerCase().includes('generate') ||
            text.toLowerCase().includes('create playbook') ||
            text.toLowerCase().includes('ai generating') ||
            text.toLowerCase().includes('claude')
          )) {
            features.push({
              text: text.trim(),
              tagName: el.tagName,
              type: el.type || 'unknown'
            });
          }
        });
        return features;
      });
      
      console.log('Template/AI features found:', templateFeatures);
      
    } catch (error) {
      console.log('Templates page error:', error.message);
    }
    
    // Final network analysis
    console.log('\n=== NETWORK ANALYSIS ===');
    console.log('All network requests:');
    networkRequests.forEach(req => {
      if (req.url.includes('localhost:3000')) {
        console.log(`${req.method} ${req.url}`);
      }
    });
    
    // Wait before closing
    console.log('\nTest completed. Keeping browser open for 10 seconds...');
    await page.waitForTimeout(10000);
    
  } catch (error) {
    console.error('Test error:', error);
    await page.screenshot({ 
      path: '/Users/ronjohnson/Desktop/Playbook Builder/Consulting-Doc-Tool/test-results/error-screenshot.png' 
    });
  } finally {
    await browser.close();
  }
}

// Run the test
testDashboardExperience().catch(console.error);