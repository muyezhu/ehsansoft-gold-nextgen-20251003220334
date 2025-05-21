@echo off
echo Clearing Next.js cache...
rmdir /s /q .next\cache 2>nul
echo Clearing node_modules\.cache...
rmdir /s /q node_modules\.cache 2>nul

echo Setting NODE_OPTIONS to increase memory limit
set NODE_OPTIONS=--max-old-space-size=8192

echo Starting Next.js dev server...
node start-dev.js 