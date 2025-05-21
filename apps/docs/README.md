# MelliGold Documentation Site

This is the official documentation site for MelliGold, built with Next.js, Tailwind CSS, and Markdown.

## Features

- 📝 Markdown-based content management
- 🔍 Full-text search across all documentation
- 📊 API reference documentation
- 📚 User guides and tutorials
- 🔄 Version selector for API documentation (v1 and v2)
- 🎨 Dark/light mode support
- 📱 Fully responsive design

## Getting Started

### Prerequisites

- Node.js (v18+)
- pnpm

### Installation

```bash
pnpm install
```

### Development

```bash
pnpm dev
```

The documentation site will be available at http://localhost:3001.

## Content Structure

- `/content` - Markdown documentation files
  - `/content/api` - API reference documentation
  - `/content/guides` - User guides and tutorials
  - `/content/v1` - Version 1 API documentation
  - `/content/v2` - Version 2 API documentation

## Adding Documentation

### Adding a New Guide

1. Create a new markdown file in `/content/guides/`
2. Add frontmatter metadata at the top of the file:

```markdown
---
title: Guide Title
keywords: [keyword1, keyword2]
date: YYYY-MM-DD
---

# Your Guide Content
```

3. Write your documentation in Markdown format

### Adding API Documentation

1. Create a new markdown file in the appropriate directory:
   - For v1 API: `/content/v1/`
   - For v2 API: `/content/v2/`
2. Add frontmatter metadata
3. Write your API documentation

## Search Functionality

The search feature indexes all documentation content for quick retrieval. It supports:

- Full-text search across all content
- Filtering by section and version
- Keyword weighting for better results

## Deployment

The documentation site is built and deployed automatically via CI/CD pipeline.

## Contributing

1. Create a new branch for your changes
2. Make your changes to the documentation
3. Submit a pull request for review
