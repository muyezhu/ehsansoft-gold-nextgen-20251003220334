# Profile Services Consolidation

## Overview

As part of our code cleanup efforts, we've consolidated the redundant profile service modules:

- `profile.py` - Original profile service with extensive 2FA and security features
- `profiles.py` - Newer version with cleaner API design but less functionality

These have been merged into a single consolidated module:

- `profile_consolidated.py` - Unified profile service that maintains backward compatibility

## Key Benefits

1. **Eliminated Code Duplication**: Reduced redundant models and endpoint implementations
2. **Maintained Backward Compatibility**: Both `/profile` and `/profiles` API paths still work
3. **Centralized Business Logic**: All profile-related code in one place
4. **Improved Maintenance**: Single source of truth for profile functionality

## Implementation Details

The consolidated module:

- Creates multiple router objects to maintain API compatibility
- Uses function decorators to register endpoints on multiple routers
- Harmonizes model field names (e.g., `phone` vs `phone_number`)
- Provides a unified `include_routers()` function for app startup

## Next Steps

The old modules (`profile.py` and `profiles.py`) should be deprecated with eventual removal in a future release. For now, they are kept to prevent breaking any direct imports from other modules.

We recommend:

1. Use `from app.services.profile_consolidated import ...` for all new code
2. Gradually migrate any remaining direct references to the old modules 
3. Complete removal planned for Q3 2025 