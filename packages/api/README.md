# DEPRECATED: Legacy Node.js API 

> **IMPORTANT**: This API code is deprecated and has been archived to `archived-node-api/packages_api_backup/`. 
> The active API implementation is now in the FastAPI application located at `apps/api/`.

## Migration Information

As part of the architecture consolidation plan outlined in `archi.md`, the Node.js/Express API has been deprecated and archived. All functionality has been migrated to the FastAPI-based implementation.

## For Developers

- **New Development**: All new API development should occur in `apps/api/` using FastAPI
- **Archived Code**: If you need to reference the old implementation, check `archived-node-api/packages_api_backup/`
- **Documentation**: Updated API documentation is available in the FastAPI app at `/api/docs` in non-production environments

## Why We Migrated

The migration from Node.js to FastAPI was done to:
1. Consolidate our backend technology stack
2. Simplify deployment and operations
3. Take advantage of FastAPI's type system, validation, and documentation features
4. Implement a more consistent data model with SQLModel

## Status

- ✅ All functionality migrated to FastAPI
- ✅ Node.js API code archived for reference
- ✅ CI/CD adjusted to build only the FastAPI application
- ✅ Documentation updated

If you have any questions about this transition, please refer to the architecture plan in `archi.md` or contact the engineering team. 