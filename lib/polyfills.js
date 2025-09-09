/**
 * Polyfills for NextAuth compatibility during build
 * Fixes 'self is not defined' errors in server environment
 */

// For server environments (Node.js/Next.js build)
if (typeof global !== 'undefined' && typeof global.self === 'undefined') {
  Object.defineProperty(global, 'self', {
    value: global,
    writable: true,
    enumerable: true,
    configurable: true
  })
}

// Fallback for other scenarios
if (typeof self === 'undefined' && typeof globalThis !== 'undefined') {
  globalThis.self = globalThis
}

// Console log for debugging
if (process.env.NODE_ENV === 'development') {
  console.log('🔧 NextAuth polyfills loaded, self defined:', typeof self !== 'undefined')
}