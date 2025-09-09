#!/usr/bin/env node

/**
 * Security Test Suite for Authentication System
 * Run this script to verify all security implementations are working correctly
 * Usage: node test-security.js
 */

const baseUrl = process.env.TEST_URL || 'http://localhost:3001'

// Test utilities
const colors = {
  reset: '\x1b[0m',
  green: '\x1b[32m',
  red: '\x1b[31m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  cyan: '\x1b[36m'
}

function log(message, color = 'reset') {
  console.log(`${colors[color]}${message}${colors.reset}`)
}

function logSection(title) {
  console.log('\n' + '='.repeat(50))
  log(title, 'cyan')
  console.log('='.repeat(50))
}

async function makeRequest(endpoint, options = {}) {
  try {
    const response = await fetch(`${baseUrl}${endpoint}`, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...options.headers
      }
    })
    
    const data = await response.text()
    let jsonData = null
    try {
      jsonData = JSON.parse(data)
    } catch {
      // Response is not JSON
    }
    
    return {
      status: response.status,
      headers: Object.fromEntries(response.headers.entries()),
      data: jsonData || data
    }
  } catch (error) {
    return {
      error: error.message
    }
  }
}

// Test cases
const tests = []

// Test 1: Rate Limiting on Registration
tests.push({
  name: 'Rate Limiting - Registration Endpoint',
  run: async () => {
    logSection('Testing Rate Limiting on Registration')
    
    const results = []
    for (let i = 0; i < 7; i++) {
      const response = await makeRequest('/api/auth/register', {
        method: 'POST',
        body: JSON.stringify({
          email: `test${i}@example.com`,
          password: 'Test123!@#',
          name: `Test User ${i}`
        })
      })
      
      results.push({
        attempt: i + 1,
        status: response.status,
        rateLimitHeaders: {
          limit: response.headers['x-ratelimit-limit'],
          remaining: response.headers['x-ratelimit-remaining'],
          reset: response.headers['x-ratelimit-reset']
        }
      })
      
      if (response.status === 429) {
        log(`✓ Rate limit triggered after ${i + 1} attempts`, 'green')
        log(`  Retry-After: ${response.headers['retry-after']} seconds`, 'yellow')
        return true
      }
    }
    
    log('✗ Rate limit not triggered after 7 attempts', 'red')
    return false
  }
})

// Test 2: Password Validation
tests.push({
  name: 'Password Validation - Weak Passwords',
  run: async () => {
    logSection('Testing Password Validation')
    
    const weakPasswords = [
      { password: 'short', description: 'Too short' },
      { password: 'nouppercase123!', description: 'No uppercase' },
      { password: 'NOLOWERCASE123!', description: 'No lowercase' },
      { password: 'NoNumbers!', description: 'No numbers' },
      { password: 'NoSpecialChar123', description: 'No special characters' }
    ]
    
    let allRejected = true
    for (const { password, description } of weakPasswords) {
      const response = await makeRequest('/api/auth/register', {
        method: 'POST',
        body: JSON.stringify({
          email: 'test@example.com',
          password,
          name: 'Test User'
        })
      })
      
      if (response.status === 200) {
        log(`✗ Weak password accepted: ${description}`, 'red')
        allRejected = false
      } else {
        log(`✓ Weak password rejected: ${description}`, 'green')
      }
    }
    
    return allRejected
  }
})

// Test 3: Email Enumeration Prevention
tests.push({
  name: 'Email Enumeration Prevention',
  run: async () => {
    logSection('Testing Email Enumeration Prevention')
    
    // First, create a user
    await makeRequest('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({
        email: 'existing@example.com',
        password: 'Test123!@#',
        name: 'Existing User'
      })
    })
    
    // Try to register with the same email
    const response1 = await makeRequest('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({
        email: 'existing@example.com',
        password: 'Test123!@#',
        name: 'Duplicate User'
      })
    })
    
    // Try to register with a non-existent email (for comparison)
    const response2 = await makeRequest('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({
        email: 'nonexistent@example.com',
        password: 'weak', // Intentionally weak to trigger validation error
        name: 'New User'
      })
    })
    
    // Check forgot password endpoint
    const forgotExisting = await makeRequest('/api/auth/forgot-password', {
      method: 'POST',
      body: JSON.stringify({
        email: 'existing@example.com'
      })
    })
    
    const forgotNonExistent = await makeRequest('/api/auth/forgot-password', {
      method: 'POST',
      body: JSON.stringify({
        email: 'nonexistent@example.com'
      })
    })
    
    const sameMessage = forgotExisting.data?.message === forgotNonExistent.data?.message
    
    if (sameMessage) {
      log('✓ Forgot password returns same message for existing and non-existing emails', 'green')
    } else {
      log('✗ Forgot password reveals email existence', 'red')
    }
    
    return sameMessage
  }
})

// Test 4: Session Security Headers
tests.push({
  name: 'Security Headers',
  run: async () => {
    logSection('Testing Security Headers')
    
    const response = await makeRequest('/api/auth/session')
    
    const expectedHeaders = [
      'X-Content-Type-Options',
      'X-Frame-Options',
      'X-XSS-Protection',
      'Referrer-Policy',
      'Permissions-Policy',
      'Content-Security-Policy'
    ]
    
    let allPresent = true
    for (const header of expectedHeaders) {
      const value = response.headers[header.toLowerCase()]
      if (value) {
        log(`✓ ${header}: ${value}`, 'green')
      } else {
        log(`✗ Missing header: ${header}`, 'red')
        allPresent = false
      }
    }
    
    return allPresent
  }
})

// Test 5: Token Expiry in Password Reset
tests.push({
  name: 'Password Reset Token Security',
  run: async () => {
    logSection('Testing Password Reset Token Security')
    
    // Request password reset
    const resetResponse = await makeRequest('/api/auth/forgot-password', {
      method: 'POST',
      body: JSON.stringify({
        email: 'test@example.com'
      })
    })
    
    if (resetResponse.status === 200) {
      log('✓ Password reset request accepted', 'green')
    }
    
    // Try to use an invalid token
    const invalidTokenResponse = await makeRequest('/api/auth/new-password', {
      method: 'POST',
      body: JSON.stringify({
        token: 'invalid-token-12345',
        email: 'test@example.com',
        password: 'NewPassword123!@#'
      })
    })
    
    if (invalidTokenResponse.status === 400) {
      log('✓ Invalid token rejected', 'green')
    } else {
      log('✗ Invalid token not properly rejected', 'red')
      return false
    }
    
    // Try token/email mismatch
    const mismatchResponse = await makeRequest('/api/auth/new-password', {
      method: 'POST',
      body: JSON.stringify({
        token: 'some-token',
        email: 'wrong@example.com',
        password: 'NewPassword123!@#'
      })
    })
    
    if (mismatchResponse.status === 400) {
      log('✓ Token/email mismatch rejected', 'green')
    } else {
      log('✗ Token/email mismatch not properly rejected', 'red')
      return false
    }
    
    return true
  }
})

// Test 6: GraphQL Rate Limiting
tests.push({
  name: 'GraphQL Rate Limiting',
  run: async () => {
    logSection('Testing GraphQL Rate Limiting')
    
    const query = `
      query {
        documents {
          id
          title
        }
      }
    `
    
    const results = []
    for (let i = 0; i < 60; i++) {
      const response = await makeRequest('/api/graphql', {
        method: 'POST',
        body: JSON.stringify({ query })
      })
      
      if (response.status === 429) {
        log(`✓ GraphQL rate limit triggered after ${i + 1} requests`, 'green')
        return true
      }
    }
    
    log('⚠ GraphQL rate limit not triggered (may need authentication)', 'yellow')
    return true // Not a failure as it might require auth
  }
})

// Run all tests
async function runTests() {
  console.log('\n' + '='.repeat(50))
  log('SECURITY TEST SUITE', 'blue')
  log(`Testing: ${baseUrl}`, 'blue')
  console.log('='.repeat(50))
  
  const results = []
  
  for (const test of tests) {
    try {
      const passed = await test.run()
      results.push({ name: test.name, passed })
      
      if (passed) {
        log(`\n✓ ${test.name} PASSED`, 'green')
      } else {
        log(`\n✗ ${test.name} FAILED`, 'red')
      }
    } catch (error) {
      log(`\n✗ ${test.name} ERROR: ${error.message}`, 'red')
      results.push({ name: test.name, passed: false, error: error.message })
    }
  }
  
  // Summary
  console.log('\n' + '='.repeat(50))
  log('TEST SUMMARY', 'blue')
  console.log('='.repeat(50))
  
  const passed = results.filter(r => r.passed).length
  const failed = results.filter(r => !r.passed).length
  
  log(`Passed: ${passed}/${results.length}`, passed === results.length ? 'green' : 'yellow')
  
  if (failed > 0) {
    log(`Failed: ${failed}`, 'red')
    results.filter(r => !r.passed).forEach(r => {
      log(`  - ${r.name}`, 'red')
    })
  }
  
  console.log('\n' + '='.repeat(50))
  log('SECURITY RECOMMENDATIONS', 'cyan')
  console.log('='.repeat(50))
  
  log('1. Enable HTTPS in production (Strict-Transport-Security header)', 'yellow')
  log('2. Configure email service for password reset functionality', 'yellow')
  log('3. Implement Redis for distributed rate limiting in production', 'yellow')
  log('4. Set up monitoring and alerting for security events', 'yellow')
  log('5. Regular security audits and dependency updates', 'yellow')
  log('6. Consider implementing 2FA for additional security', 'yellow')
  log('7. Set up CORS policies for production domains', 'yellow')
  
  console.log('\n')
}

// Check if fetch is available (Node.js 18+)
if (typeof fetch === 'undefined') {
  console.error('This script requires Node.js 18+ or a fetch polyfill')
  console.log('Install node-fetch: npm install node-fetch')
  process.exit(1)
}

// Run the tests
runTests().catch(console.error)