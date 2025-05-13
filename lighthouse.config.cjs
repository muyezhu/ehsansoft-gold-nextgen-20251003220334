module.exports = {
  ci: {
    collect: {
      numberOfRuns: 3,
      url: ['http://localhost:3000/', 'http://localhost:3000/dashboard', 'http://localhost:3000/trading'],
      startServerCommand: 'npm run start',
      settings: {
        preset: 'desktop',
        onlyCategories: ['performance', 'accessibility', 'best-practices', 'seo'],
        skipAudits: ['uses-http2'],
        // Adding budget for JavaScript
        budgets: [
          {
            path: '/',
            resourceSizes: [
              {
                resourceType: 'script',
                budget: 300 // 300 kB budget for JavaScript
              }
            ]
          }
        ]
      },
    },
    upload: {
      target: 'temporary-public-storage',
    },
    assert: {
      assertions: {
        'categories:performance': ['error', { minScore: 0.9 }],
        'categories:accessibility': ['error', { minScore: 0.9 }],
        'categories:best-practices': ['error', { minScore: 0.9 }],
        'categories:seo': ['error', { minScore: 0.9 }],
        'first-contentful-paint': ['warn', { maxNumericValue: 2000 }],
        'interactive': ['warn', { maxNumericValue: 3500 }],
        'largest-contentful-paint': ['error', { maxNumericValue: 2500 }], // LCP ≤2.5s as required
        'cumulative-layout-shift': ['warn', { maxNumericValue: 0.1 }],
        'total-byte-weight': ['warn', { maxNumericValue: 1000000 }], // 1MB total
        'max-potential-fid': ['warn', { maxNumericValue: 100 }],
      },
    },
  },
}; 