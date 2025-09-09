/**
 * Test file to verify Jest configuration and module resolution
 */

// Test that @/ import resolution works correctly
import { WorkstreamApi } from '@/features/workstream/api/WorkstreamApi'

describe('Jest Configuration Test', () => {
  it('should resolve @/ imports correctly', () => {
    // If this test runs without import errors, the configuration is correct
    expect(WorkstreamApi).toBeDefined()
    expect(typeof WorkstreamApi.saveWorkstream).toBe('function')
    expect(typeof WorkstreamApi.getWorkstreams).toBe('function')
    expect(typeof WorkstreamApi.getWorkstream).toBe('function')
    expect(typeof WorkstreamApi.updateWorkstream).toBe('function')
    expect(typeof WorkstreamApi.deleteWorkstream).toBe('function')
  })

  it('should have correct Jest environment', () => {
    // Verify jsdom environment is loaded
    expect(typeof window).toBe('object')
    expect(typeof document).toBe('object')
    expect(typeof localStorage).toBe('object')
  })

  it('should have localStorage mock from jest.setup.js', () => {
    // Verify our jest.setup.js is being loaded
    expect(localStorage.setItem).toBeDefined()
    expect(localStorage.getItem).toBeDefined()
    expect(localStorage.removeItem).toBeDefined()
    expect(localStorage.clear).toBeDefined()
  })
})