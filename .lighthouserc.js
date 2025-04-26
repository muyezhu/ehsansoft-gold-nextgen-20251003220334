module.exports = {
  ci: {
    collect: {
      // Configure collecting artifacts
      numberOfRuns: 3,
      startServerCommand: 'npm run start',
      url: ['http://localhost:3000', 'http://localhost:3000/trading', 'http://localhost:3000/dashboard'],
      settings: {
        // Use desktop configuration for reports
        preset: 'desktop',
        // Skip the slow PWA category
        onlyCategories: ['performance', 'accessibility', 'best-practices', 'seo'],
      },
    },
    assert: {
      // Assert against the results from the collect phase
      assertions: {
        // Performance scores
        'categories:performance': ['warn', {minScore: 0.90}],
        'categories:accessibility': ['error', {minScore: 0.90}],
        'categories:best-practices': ['error', {minScore: 0.90}],
        'categories:seo': ['error', {minScore: 0.90}],
        
        // Performance metrics
        'first-contentful-paint': ['warn', {maxNumericValue: 1800}],
        'interactive': ['warn', {maxNumericValue: 3800}],
        'max-potential-fid': ['warn', {maxNumericValue: 300}],
        'cumulative-layout-shift': ['warn', {maxNumericValue: 0.1}],
        'largest-contentful-paint': ['warn', {maxNumericValue: 2500}],
        
        // Other important audits
        'no-document-write': 'error',
        'uses-responsive-images': 'error',
        'uses-rel-preconnect': 'warn',
        'unused-javascript': ['warn', {maxLength: 1}],
      },
    },
    upload: {
      // Upload results to temporary storage
      target: 'temporary-public-storage',
    },
  },
}; 