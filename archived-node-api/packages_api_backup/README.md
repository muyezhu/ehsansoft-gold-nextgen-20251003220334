# Archived Node.js API Code

This directory contains archived Node.js API code that was previously located in the `packages/api` directory. The code was archived on May 16, 2025 as part of the migration from the Node.js/Express backend to a pure FastAPI backend.

## Motivation

The codebase was moving toward standardizing on FastAPI for backend services:
1. The dual-backend approach led to deployment confusion
2. Maintaining both Node.js and Python codebases increased complexity
3. A single backend technology stack simplifies development and operations

## Contents

This archive includes:
- Node.js/Express API code
- Documentation
- Related build and configuration files

## Reference

This archiving task was part of the "Core Infrastructure & Data Layer" section in the architecture plan (archi.md):
> Remove legacy Node/Express code; archive or delete to prevent deployment confusion.

## Note

If you need to reference this code, please do not reintroduce it to the main codebase. Instead, extract the specific patterns or business logic needed for reference purposes. 