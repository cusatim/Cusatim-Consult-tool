// Apply NextAuth polyfills globally
if (typeof global !== 'undefined' && typeof global.self === 'undefined') {
  Object.defineProperty(global, 'self', {
    value: global,
    writable: true,
    enumerable: true,
    configurable: true
  })
}

/** @type {import('next').NextConfig} */
const nextConfig = {
  eslint: {
    ignoreDuringBuilds: true,
  },
  typescript: {
    ignoreBuildErrors: true,
  },
  
  // Skip prerendering for API routes during build to avoid NextAuth issues
  skipMiddlewareUrlNormalize: true,
  skipTrailingSlashRedirect: true,
  
  // Performance & Bundle Optimization
  poweredByHeader: false,
  compress: true,
  
  // Image Optimization
  images: {
    unoptimized: false,
    formats: ['image/webp', 'image/avif'],
    deviceSizes: [640, 750, 828, 1080, 1200, 1920, 2048, 3840],
    imageSizes: [16, 32, 48, 64, 96, 128, 256, 384],
    minimumCacheTTL: 60,
    dangerouslyAllowSVG: true,
    contentSecurityPolicy: "default-src 'self'; script-src 'none'; sandbox;",
  },

  // Bundle Analysis and Optimization
  experimental: {
    optimizeServerReact: true,
  },
  
  // Server external packages
  serverExternalPackages: ['next-auth', '@apollo/client'],

  // Webpack Optimizations
  webpack: (config, { dev, isServer, webpack }) => {
    // Fix drizzle-orm missing dependency issue in rate-limiter-flexible
    config.resolve.alias = {
      ...config.resolve.alias,
      'drizzle-orm': false, // Ignore drizzle-orm since we don't use it
    }
    
    // Fix NextAuth 'self is not defined' in server builds
    if (isServer) {
      // Override webpack's self reference to use globalThis and ensure it has the required structures
      config.output = {
        ...config.output,
        globalObject: '(typeof self !== "undefined" ? self : typeof globalThis !== "undefined" ? globalThis : this)'
      }
      
      if (webpack) {
        config.plugins = [
          ...config.plugins,
          new webpack.DefinePlugin({
            'self': '(typeof self !== "undefined" ? self : typeof globalThis !== "undefined" ? globalThis : this)',
          }),
        ]
      }
      
      config.resolve.fallback = {
        ...config.resolve.fallback,
        'fs': false,
        'path': false,
        'crypto': false,
      }
    }

    // Production optimizations
    if (!dev) {
      config.optimization = {
        ...config.optimization,
        splitChunks: {
          chunks: 'all',
          cacheGroups: {
            // Apollo Client bundle
            apollo: {
              test: /[\\/]node_modules[\\/](@apollo|graphql)[\\/]/,
              name: 'apollo',
              chunks: 'all',
              priority: 10,
            },
            // NextAuth bundle
            nextauth: {
              test: /[\\/]node_modules[\\/]next-auth[\\/]/,
              name: 'nextauth', 
              chunks: 'all',
              priority: 10,
            },
            // Prisma client
            prisma: {
              test: /[\\/]node_modules[\\/]@prisma[\\/]/,
              name: 'prisma',
              chunks: 'all',
              priority: 10,
            },
            // Large vendor libraries
            vendor: {
              test: /[\\/]node_modules[\\/](react|react-dom|framer-motion)[\\/]/,
              name: 'vendor',
              chunks: 'all',
              priority: 5,
            }
          }
        }
      }
    }

    return config
  },

  // Headers for Performance
  async headers() {
    return [
      {
        source: '/public/:path*',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=31536000, immutable'
          }
        ],
      },
      {
        source: '/((?!api)(?!_next).*)',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=0, s-maxage=86400, stale-while-revalidate=86400'
          }
        ],
      }
    ]
  },

  // Rewrites for cleaner URLs
  async rewrites() {
    return [
      {
        source: '/playbook/:slug',
        destination: '/public/:slug'
      }
    ]
  },

  // Output file tracing for better deployment
  outputFileTracingRoot: '.',
  
  // Environment configuration
  env: {
    BUILD_TIME: new Date().toISOString(),
    // Dynamic NEXTAUTH_URL based on PORT for development
    NEXTAUTH_URL: process.env.NEXTAUTH_URL || `http://localhost:${process.env.PORT || '3000'}`,
  },

  // Static generation optimization
  trailingSlash: false,
  generateBuildId: async () => {
    return `build-${Date.now()}`
  },
  
  // Prevent prerendering issues with dynamic pages
  experimental: {
    optimizeServerReact: true,
  }
}

export default nextConfig
