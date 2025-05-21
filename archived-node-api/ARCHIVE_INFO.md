# Node.js API Archive Information

## Archived API Code:
- **Location**: `archived-node-api/packages_api_backup/`
- **Archive Date**: May 16, 2025
- **Original Location**: `packages/api/`

## Archiving Context
This archive was created as part of implementing the task "Remove legacy Node/Express code; archive or delete to prevent deployment confusion" from the architecture plan (archi.md).

## Contents
The archived Node.js/Express API includes:
- Main API entry points and routes
- Database migration and transaction handling 
- Rate limiting middleware
- Documentation
- Testing utilities
- Schema definitions

## Original Purpose
The Node.js API was part of a dual-backend architecture where some functionality was implemented in Node.js/Express and other functionality in Python/FastAPI. This led to deployment confusion and maintenance overhead. The decision was made to standardize on a single backend technology (FastAPI) for simpler development and operations.

## Reference
Archived files can be accessed from this directory but should not be reintroduced to the main codebase. If patterns or business logic are needed, they should be reimplemented in the current FastAPI framework. 