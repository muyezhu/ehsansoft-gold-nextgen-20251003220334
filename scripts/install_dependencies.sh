#!/bin/bash

# Navigate to the UI package directory
cd packages/ui

# Install dependencies
npm install class-variance-authority clsx tailwind-merge

# Install dev dependencies 
npm install -D @types/node @types/react @types/react-dom

# Navigate to the web app directory
cd ../../apps/web

# Install beautifulsoup4 for the page generation script
pip install beautifulsoup4

echo "✅ Dependencies installed successfully!" 