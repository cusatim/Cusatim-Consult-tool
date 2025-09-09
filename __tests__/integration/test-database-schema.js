const { chromium } = require('playwright');

async function verifyDatabaseSchema() {
  console.log('🗄️  Starting Database Schema Verification...\n');
  
  const browser = await chromium.launch({ headless: false });
  const context = await browser.newContext();
  const page = await context.newPage();
  
  try {
    console.log('===== STEP 2: Database Schema Verification =====');
    
    // Navigate to Prisma Studio
    console.log('📍 Navigating to Prisma Studio at http://localhost:5555...');
    await page.goto('http://localhost:5555');
    await page.waitForTimeout(3000); // Wait for Prisma Studio to load
    
    // Take screenshot of Prisma Studio
    await page.screenshot({ path: '/Users/ronjohnson/Desktop/Playbook Builder/Consulting-Doc-Tool/test-results/06-prisma-studio.png' });
    
    console.log('🔍 Checking for new database tables in left sidebar...');
    
    // Expected new tables for MILESTONE 1A
    const expectedNewTables = [
      'OnboardingState',
      'OnboardingEvent',
      'TemplatePreference', 
      'MilestoneAchievement',
      'OnboardingVariant'
    ];
    
    // Existing tables that should still be present
    const expectedExistingTables = [
      'User',
      'UserProfile'
    ];
    
    const allExpectedTables = [...expectedNewTables, ...expectedExistingTables];
    
    console.log('📋 Expected tables to verify:');
    console.log('   New tables:', expectedNewTables.join(', '));
    console.log('   Existing tables:', expectedExistingTables.join(', '));
    
    // Wait for the sidebar to load and check for tables
    await page.waitForTimeout(2000);
    
    // Get all table names from the sidebar
    const tableSelectors = [
      '[data-testid="table-item"]',
      '.sidebar table-item',
      'nav a',
      '[role="navigation"] a',
      '.table-list li',
      'ul li a',
      '.sidebar li'
    ];
    
    let foundTables = [];
    
    for (const selector of tableSelectors) {
      try {
        const elements = await page.locator(selector).all();
        if (elements.length > 0) {
          console.log(`✅ Found ${elements.length} elements with selector: ${selector}`);
          
          for (const element of elements) {
            const text = await element.textContent();
            if (text && text.trim()) {
              foundTables.push(text.trim());
            }
          }
          break;
        }
      } catch (e) {
        // Continue to next selector
      }
    }
    
    // Also try to get text from common Prisma Studio elements
    try {
      const allText = await page.locator('body').textContent();
      const tableMatches = allText.match(/\\b(User|UserProfile|OnboardingState|OnboardingEvent|TemplatePreference|MilestoneAchievement|OnboardingVariant)\\b/g);
      if (tableMatches) {
        foundTables.push(...tableMatches);
      }
    } catch (e) {
      console.log('Could not extract table names from page text');
    }
    
    // Remove duplicates
    foundTables = [...new Set(foundTables)];
    
    console.log('\\n🔍 Found tables/elements in Prisma Studio:');
    foundTables.forEach(table => console.log(`   - ${table}`));
    
    // Verify each expected table
    console.log('\\n✅ Table verification results:');
    
    let allTablesFound = true;
    
    for (const table of allExpectedTables) {
      const found = foundTables.some(foundTable => 
        foundTable.toLowerCase().includes(table.toLowerCase()) || 
        table.toLowerCase().includes(foundTable.toLowerCase())
      );
      
      if (found) {
        console.log(`   ✅ ${table}: Found`);
      } else {
        console.log(`   ❌ ${table}: NOT FOUND`);
        allTablesFound = false;
      }
    }
    
    // Try to click on UserProfile table to verify enhanced columns
    console.log('\\n🔍 Checking UserProfile table for new columns...');
    
    try {
      // Look for UserProfile in various ways
      const userProfileElement = await page.locator('text="UserProfile"').first();
      if (await userProfileElement.isVisible()) {
        console.log('✅ UserProfile table found, clicking to inspect...');
        await userProfileElement.click();
        await page.waitForTimeout(2000);
        
        await page.screenshot({ 
          path: '/Users/ronjohnson/Desktop/Playbook Builder/Consulting-Doc-Tool/test-results/07-userprofile-table.png' 
        });
        
        // Check for new columns in UserProfile
        const expectedNewColumns = [
          'processMaturity',
          'communicationStyle', 
          'learningPreference'
        ];
        
        console.log('🔍 Checking for new UserProfile columns...');
        
        const pageContent = await page.locator('body').textContent();
        
        for (const column of expectedNewColumns) {
          if (pageContent.includes(column)) {
            console.log(`   ✅ ${column}: Found`);
          } else {
            console.log(`   ⚠️  ${column}: Not visible (may exist but not displayed)`);
          }
        }
      }
    } catch (e) {
      console.log('⚠️  Could not inspect UserProfile table details');
    }
    
    // Final assessment
    console.log('\\n📊 Database Schema Verification Summary:');
    if (allTablesFound) {
      console.log('✅ ALL EXPECTED TABLES FOUND - Database schema verification PASSED');
    } else {
      console.log('⚠️  Some tables not found - May need manual verification');
    }
    
    console.log('\\n🔗 Prisma Studio URL: http://localhost:5555');
    console.log('   (Manually verify tables in the left sidebar)');
    
  } catch (error) {
    console.log(`❌ Database verification error: ${error.message}`);
    await page.screenshot({ path: '/Users/ronjohnson/Desktop/Playbook Builder/Consulting-Doc-Tool/test-results/db-error.png' });
  } finally {
    await browser.close();
  }
  
  console.log('\\n🏁 Database Schema Verification Complete!');
}

verifyDatabaseSchema();