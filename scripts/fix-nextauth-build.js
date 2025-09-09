#!/usr/bin/env node

/**
 * Script to fix NextAuth build issues by adding polyfill imports and dynamic exports
 * to all API routes that use NextAuth functionality
 */

const fs = require('fs');
const path = require('path');

const filesToFix = [
  'app/api/metrics/route.ts',
  'app/api/playbook/generate/route.ts',
  'app/api/auth/onboarding-status/route.ts',
  'app/api/run-of-show/route.ts',
  'app/api/run-of-show/[id]/route.ts',
  'app/api/run-of-show/[id]/export/route.ts',
  'app/api/run-of-show/[id]/share/route.ts',
  'app/api/admin/metrics/route.ts',
  'app/api/user/profile/route.ts',
  'app/api/user/onboarding-status/route.ts',
  'app/api/profile/delete-account/route.ts',
  'app/api/profile/upload-image/route.ts',
  'app/api/ai/process-discovery/route.ts',
  'app/api/onboarding/complete/route.ts',
  'app/api/onboarding/company/route.ts',
  'app/api/debug/routing-recovery/route.ts',
  'app/api/debug/reset-onboarding/route.ts'
];

function fixFile(filePath) {
  try {
    const content = fs.readFileSync(filePath, 'utf8');
    
    // Check if already has polyfill import
    if (content.includes("import '@/lib/polyfills.js'")) {
      console.log(`✓ ${filePath} already has polyfill import`);
    } else {
      // Add polyfill import at the top
      let newContent = content;
      
      // Find the first import line and add polyfill before it
      const firstImportMatch = content.match(/^import\s/m);
      if (firstImportMatch) {
        const insertIndex = content.indexOf(firstImportMatch[0]);
        newContent = content.slice(0, insertIndex) + 
                    "// Import polyfills first to fix 'self is not defined' error\n" +
                    "import '@/lib/polyfills.js'\n" +
                    content.slice(insertIndex);
      }
      
      // Add dynamic export at the end if not present
      if (!newContent.includes("export const dynamic = 'force-dynamic'")) {
        if (!newContent.endsWith('\n')) {
          newContent += '\n';
        }
        newContent += "\n// Force dynamic rendering to prevent static analysis issues during build\n";
        newContent += "export const dynamic = 'force-dynamic'\n";
      }
      
      fs.writeFileSync(filePath, newContent);
      console.log(`✓ Fixed ${filePath}`);
    }
    
  } catch (error) {
    console.error(`✗ Error fixing ${filePath}:`, error.message);
  }
}

console.log('Fixing NextAuth build issues...\n');

filesToFix.forEach(relativePath => {
  const fullPath = path.join(process.cwd(), relativePath);
  if (fs.existsSync(fullPath)) {
    fixFile(fullPath);
  } else {
    console.log(`- Skipping ${relativePath} (file not found)`);
  }
});

console.log('\nDone!');