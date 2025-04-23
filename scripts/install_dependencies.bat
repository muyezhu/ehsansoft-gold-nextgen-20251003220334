@echo off
echo Installing dependencies...

rem Navigate to the UI package directory
cd packages\ui

rem Install dependencies
call npm install class-variance-authority clsx tailwind-merge

rem Install dev dependencies 
call npm install -D @types/node @types/react @types/react-dom

rem Navigate to the web app directory
cd ..\..\apps\web

rem Install beautifulsoup4 for the page generation script
pip install beautifulsoup4

echo ✅ Dependencies installed successfully!
cd ..\.. 