#!/usr/bin/env node

/**
 * Script to fix NextAuth pages by adding polyfill imports and dynamic exports
 * to all pages that use getServerSession or getAuthContext
 */

const fs = require('fs');
const path = require('path');

const pagesToFix = [
  'app/playbook/create/page.tsx',
  'app/run-of-show/[id]/page.tsx',
  'app/run-of-show/create/page.tsx',
  'app/workspace/page.tsx',
  'app/templates/page.tsx',
  'app/onboarding/page.tsx'
];

function fixPage(filePath) {
  try {
    const content = fs.readFileSync(filePath, 'utf8');
    
    // Check if already has polyfill import
    if (content.includes("import '@/lib/polyfills.js'")) {
      console.log(`✓ ${filePath} already has polyfill import`);
    } else {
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

console.log('Fixing NextAuth pages for production build...\n');

pagesToFix.forEach(relativePath => {
  const fullPath = path.join(process.cwd(), relativePath);
  if (fs.existsSync(fullPath)) {
    fixPage(fullPath);
  } else {
    console.log(`- Skipping ${relativePath} (file not found)`);
  }
});

console.log('\nDone!');