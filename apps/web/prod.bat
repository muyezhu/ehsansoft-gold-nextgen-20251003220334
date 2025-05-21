@echo off
echo Setting NODE_OPTIONS to increase memory limit
set NODE_OPTIONS=--max-old-space-size=8192

echo Starting production build and server...
node start-prod.js 