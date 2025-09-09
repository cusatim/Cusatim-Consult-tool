const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

async function runComprehensiveTests() {
  const browser = await chromium.launch({
    headless: false,
    slowMo: 1000 // Slow down actions to observe
  });

  const context = await browser.newContext({
    viewport: { width: 1920, height: 1080 },
    recordVideo: {
      dir: '/Users/ronjohnson/Desktop/Playbook Builder/Consulting-Doc-Tool/test-results/videos'
    }
  });
  
  const page = await context.newPage();

  // Test results storage
  const testResults = {
    scenario2: {
      name: 'Dashboard Experience Testing',
      tests: [],
      screenshots: [],
      networkRequests: [],
      performanceMetrics: {}
    },
    scenario3: {
      name: 'AI Quality Check Testing', 
      tests: [],
      screenshots: [],
      networkRequests: [],
      performanceMetrics: {}
    }
  };

  console.log('🚀 Starting Comprehensive UI Testing for Claude AI Integration...\n');

  try {
    // ==============================================================
    // SCENARIO 2: Dashboard Experience Testing
    // ==============================================================
    console.log('📊 SCENARIO 2: Dashboard Experience Testing');
    console.log('============================================');
    
    // Start monitoring network requests
    const networkRequests = [];
    page.on('request', request => {
      networkRequests.push({
        url: request.url(),
        method: request.method(),
        timestamp: new Date().toISOString()
      });
    });
    
    page.on('response', response => {
      const request = networkRequests.find(req => req.url === response.url());
      if (request) {
        request.status = response.status();
        request.responseTime = Date.now();
      }
    });

    // Navigate to dashboard
    console.log('1. Navigating to localhost:3000/dashboard...');
    const navigationStart = Date.now();
    await page.goto('http://localhost:3000/dashboard', { waitUntil: 'networkidle' });
    const navigationTime = Date.now() - navigationStart;
    
    // Take initial screenshot
    await page.screenshot({
      path: '/Users/ronjohnson/Desktop/Playbook Builder/Consulting-Doc-Tool/test-results/dashboard-initial.png',
      fullPage: true
    });
    testResults.scenario2.screenshots.push('dashboard-initial.png');

    // Test 2.1: Check for loading states
    console.log('2. Testing loading states...');
    const loadingSpinners = await page.locator('[data-testid*="loading"], .loading, [aria-label*="loading" i]').count();
    const hasLoadingStates = loadingSpinners > 0;
    
    testResults.scenario2.tests.push({
      name: 'Loading States Present',
      passed: hasLoadingStates,
      details: `Found ${loadingSpinners} loading indicators`
    });

    // Wait for potential async operations
    await page.waitForTimeout(3000);

    // Test 2.2: Check for hardcoded placeholder values
    console.log('3. Checking for hardcoded placeholder values...');
    const pageContent = await page.content();
    const hardcodedValues = ['17+', '<15min', 'Your first'];
    const foundHardcodedValues = [];
    
    for (const value of hardcodedValues) {
      if (pageContent.includes(value)) {
        foundHardcodedValues.push(value);
      }
    }
    
    const hasHardcodedValues = foundHardcodedValues.length > 0;
    testResults.scenario2.tests.push({
      name: 'No Hardcoded Placeholder Values',
      passed: !hasHardcodedValues,
      details: hasHardcodedValues ? `Found hardcoded values: ${foundHardcodedValues.join(', ')}` : 'No hardcoded values detected'
    });

    // Test 2.3: Check API calls to /api/dashboard/stats
    console.log('4. Checking API integration...');
    const dashboardStatsRequests = networkRequests.filter(req => req.url.includes('/api/dashboard/stats'));
    const hasDashboardAPI = dashboardStatsRequests.length > 0;
    
    // Check for specific API errors we observed
    const apiErrorRequests = dashboardStatsRequests.filter(req => req.status >= 400);
    const hasAPIErrors = apiErrorRequests.length > 0;
    
    testResults.scenario2.tests.push({
      name: 'Dashboard Stats API Called',
      passed: hasDashboardAPI,
      details: `Found ${dashboardStatsRequests.length} API calls to dashboard stats`
    });
    
    testResults.scenario2.tests.push({
      name: 'API Requests Successful',
      passed: !hasAPIErrors,
      details: hasAPIErrors ? `Found ${apiErrorRequests.length} failed API requests` : 'All API requests successful'
    });

    // Test 2.4: Check for real data metrics
    console.log('5. Analyzing dashboard metrics...');
    const metricsElements = await page.locator('[data-testid*="metric"], .metric, .stat').all();
    const metricsData = [];
    
    for (const element of metricsElements) {
      const text = await element.textContent();
      if (text) {
        metricsData.push(text.trim());
      }
    }
    
    testResults.scenario2.tests.push({
      name: 'Real Data Metrics Present',
      passed: metricsData.length > 0,
      details: `Found metrics: ${metricsData.slice(0, 5).join(', ')}${metricsData.length > 5 ? '...' : ''}`
    });

    // Test 2.5: Performance check
    const performanceMetrics = {
      navigationTime: navigationTime,
      networkRequestCount: networkRequests.length,
      loadTime: 'Measured during navigation'
    };
    
    testResults.scenario2.performanceMetrics = performanceMetrics;
    testResults.scenario2.networkRequests = dashboardStatsRequests;

    // Take final dashboard screenshot
    await page.screenshot({
      path: '/Users/ronjohnson/Desktop/Playbook Builder/Consulting-Doc-Tool/test-results/dashboard-final.png',
      fullPage: true
    });
    testResults.scenario2.screenshots.push('dashboard-final.png');

    // ==============================================================  
    // SCENARIO 3: AI Quality Check Testing
    // ==============================================================
    console.log('\n🤖 SCENARIO 3: AI Quality Check Testing');
    console.log('======================================');

    // Clear network requests for scenario 3
    networkRequests.length = 0;

    // Navigate to template/playbook creation
    console.log('1. Navigating to template selection...');
    await page.goto('http://localhost:3000/templates', { waitUntil: 'networkidle' });
    
    await page.screenshot({
      path: '/Users/ronjohnson/Desktop/Playbook Builder/Consulting-Doc-Tool/test-results/templates-page.png',
      fullPage: true
    });
    testResults.scenario3.screenshots.push('templates-page.png');

    // Test 3.1: Look for AI generation indicators
    console.log('2. Checking for AI generation indicators...');
    const aiGeneratingElements = await page.locator('[data-testid*="ai"], [aria-label*="ai" i], :has-text("AI Generating"), :has-text("AI Generated")').count();
    
    testResults.scenario3.tests.push({
      name: 'AI Generation Indicators Present',
      passed: aiGeneratingElements > 0,
      details: `Found ${aiGeneratingElements} AI-related elements`
    });

    // Test 3.2: Look for playbook creation flow
    console.log('3. Testing playbook creation flow...');
    const createButtons = await page.locator('button:has-text("Create"), button:has-text("Generate"), a:has-text("Start")').all();
    let playbookFlowAccessible = createButtons.length > 0;
    
    if (createButtons.length > 0) {
      // Try to click on a creation button
      try {
        await createButtons[0].click({ timeout: 5000 });
        await page.waitForTimeout(2000);
        playbookFlowAccessible = true;
        
        await page.screenshot({
          path: '/Users/ronjohnson/Desktop/Playbook Builder/Consulting-Doc-Tool/test-results/playbook-creation.png',
          fullPage: true
        });
        testResults.scenario3.screenshots.push('playbook-creation.png');
      } catch (error) {
        console.log('   Could not interact with creation button:', error.message);
        playbookFlowAccessible = false;
      }
    }
    
    testResults.scenario3.tests.push({
      name: 'Playbook Creation Flow Accessible',
      passed: playbookFlowAccessible,
      details: `Found ${createButtons.length} creation buttons, flow accessible: ${playbookFlowAccessible}`
    });

    // Test 3.3: Check for Claude API integration
    console.log('4. Monitoring for Claude API calls...');
    const claudeAPIRequests = networkRequests.filter(req => 
      req.url.includes('claude') || 
      req.url.includes('anthropic') || 
      req.url.includes('/api/generate') ||
      req.url.includes('/api/ai') ||
      req.url.includes('/api/playbook')
    );
    
    testResults.scenario3.tests.push({
      name: 'Claude API Integration Active',
      passed: claudeAPIRequests.length > 0,
      details: `Found ${claudeAPIRequests.length} potential AI API calls`
    });

    // Test 3.4: Check for authentication and session management
    console.log('5. Testing authentication and session management...');
    const authRequests = networkRequests.filter(req => req.url.includes('/api/auth/session'));
    const hasAuthFlow = authRequests.length > 0;
    
    testResults.scenario3.tests.push({
      name: 'Authentication Flow Present',
      passed: hasAuthFlow,
      details: `Found ${authRequests.length} authentication requests`
    });

    // Test 3.5: Content quality assessment
    console.log('6. Assessing content quality...');
    const pageText = await page.textContent('body');
    const genericPhrases = ['template', 'example', 'sample', 'placeholder', 'lorem ipsum'];
    const professionalPhrases = ['strategy', 'consultation', 'analysis', 'recommendations', 'implementation'];
    
    let genericCount = 0;
    let professionalCount = 0;
    
    genericPhrases.forEach(phrase => {
      const regex = new RegExp(phrase, 'gi');
      const matches = pageText.match(regex);
      if (matches) genericCount += matches.length;
    });
    
    professionalPhrases.forEach(phrase => {
      const regex = new RegExp(phrase, 'gi');  
      const matches = pageText.match(regex);
      if (matches) professionalCount += matches.length;
    });
    
    const contentQuality = professionalCount > genericCount;
    
    testResults.scenario3.tests.push({
      name: 'Professional Content Quality',
      passed: contentQuality,
      details: `Professional terms: ${professionalCount}, Generic terms: ${genericCount}`
    });

    // Final screenshot
    await page.screenshot({
      path: '/Users/ronjohnson/Desktop/Playbook Builder/Consulting-Doc-Tool/test-results/scenario3-final.png',
      fullPage: true
    });
    testResults.scenario3.screenshots.push('scenario3-final.png');

    testResults.scenario3.networkRequests = claudeAPIRequests;
    testResults.scenario3.performanceMetrics = {
      totalRequests: networkRequests.length,
      aiRequests: claudeAPIRequests.length
    };

  } catch (error) {
    console.error('❌ Test execution error:', error);
    testResults.error = error.message;
  } finally {
    // Generate comprehensive report
    console.log('\n📋 GENERATING COMPREHENSIVE TEST REPORT...\n');
    
    const report = {
      timestamp: new Date().toISOString(),
      testSummary: {
        scenario2Pass: testResults.scenario2.tests.filter(t => t.passed).length,
        scenario2Total: testResults.scenario2.tests.length,
        scenario3Pass: testResults.scenario3.tests.filter(t => t.passed).length,
        scenario3Total: testResults.scenario3.tests.length
      },
      results: testResults
    };
    
    // Save detailed report
    fs.writeFileSync(
      '/Users/ronjohnson/Desktop/Playbook Builder/Consulting-Doc-Tool/test-results/comprehensive-test-report.json',
      JSON.stringify(report, null, 2)
    );
    
    // Print summary
    console.log('===============================================');
    console.log('           TEST EXECUTION SUMMARY            ');
    console.log('===============================================');
    console.log(`📊 Scenario 2 (Dashboard): ${report.testSummary.scenario2Pass}/${report.testSummary.scenario2Total} tests passed`);
    console.log(`🤖 Scenario 3 (AI Quality): ${report.testSummary.scenario3Pass}/${report.testSummary.scenario3Total} tests passed`);
    console.log('\n📁 Artifacts generated:');
    console.log('   - comprehensive-test-report.json');
    console.log('   - Screenshots: dashboard-initial.png, dashboard-final.png, templates-page.png');
    console.log('   - Video recordings in /videos directory');
    
    await browser.close();
  }
}

// Run the tests
runComprehensiveTests().catch(console.error);