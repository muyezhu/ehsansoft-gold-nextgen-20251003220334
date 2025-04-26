# Vercel Deployment Configuration

This document describes the Vercel deployment setup for the MelliGold NextGen project.

## Setup Overview

The project uses Vercel for:
- Production deployment of the main branch
- Preview deployments for pull requests
- Remote cache for faster builds

## Configuration Files

### vercel.json

The root `vercel.json` file configures:

```json
{
  "github": {
    "enabled": true,
    "silent": true,
    "autoAlias": true
  },
  "builds": [
    {
      "src": "apps/web/package.json",
      "use": "@vercel/next"
    }
  ],
  "rewrites": [
    {
      "source": "/(.*)",
      "destination": "/apps/web/$1"
    }
  ],
  "buildCache": {
    "enabledApps": ["web"]
  }
}
```

- `github.enabled`: Integrates with GitHub for automatic deployments
- `github.silent`: Prevents verbose deployment comments in PRs
- `github.autoAlias`: Automatically alias new deployments to production URLs
- `builds`: Configures which parts of the monorepo to build
- `rewrites`: Routes all traffic to the web app
- `buildCache`: Enables Remote Cache for faster builds

### GitHub Workflows

The project includes a GitHub workflow for preview deployments:

- `.github/workflows/preview-deployment.yml`: Creates Vercel preview deployments for pull requests

## Required Secrets

To enable Vercel deployments, add these secrets to your GitHub repository:

- `VERCEL_TOKEN`: A Vercel API token with deployment permissions
- `VERCEL_ORG_ID`: Your Vercel organization ID
- `VERCEL_PROJECT_ID`: The Vercel project ID for this application

## Remote Cache

Remote Cache is enabled for the web app to speed up builds by:

1. Caching build artifacts between deployments
2. Skipping redundant builds of unchanged files
3. Sharing cached artifacts between production and preview builds

## Preview Deployments

When a pull request is opened, the GitHub workflow:

1. Checks out the code
2. Sets up the build environment
3. Deploys to Vercel's preview environment
4. Comments on the PR with the preview URL

## Production Deployment

When changes are merged to the main branch, Vercel automatically:

1. Deploys the updated code to production
2. Updates DNS aliases
3. Invalidates CDN caches

## Manual Deployment

To manually deploy the application:

1. Install the Vercel CLI: `npm install -g vercel`
2. Login: `vercel login`
3. Deploy: `vercel` 