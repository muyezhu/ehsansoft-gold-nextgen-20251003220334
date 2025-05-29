# MelliGold NextGen Type System

## Type Consolidation

This directory contains TypeScript types used across the application. As part of our codebase cleanup effort, we're consolidating duplicate and overlapping types into unified versions.

### Notification Types

We've identified that notification types are defined in multiple places:

- `apps/web/types/notification.ts` - Basic UI notification types (success, error, etc.)
- `apps/web/lib/notifications.ts` - Service-level notification types
- `apps/web/lib/notifications/types.ts` - API and data model notification types

To resolve this duplication and inconsistency, we've created:

- `notification-unified.ts` - A single source of truth for all notification-related types

#### Migration Plan

1. ✅ Create unified type definitions in `notification-unified.ts`
2. ⏳ Add import aliases to maintain backward compatibility
3. ⏳ Update imports across the codebase to use the unified types
4. ⏳ Deprecate the original type files with clear comments
5. ⏳ Once all imports are updated, remove the deprecated files

### Other Type Improvements

The following type improvements are also in progress:

1. Wallet types consolidation
2. Transaction types standardization
3. Auth and user profile type alignment

## Coding Standards

When working with types in this project:

1. Always use interfaces for object types rather than type aliases
2. Use enums for finite sets of string constants
3. Follow naming conventions:
   - PascalCase for interfaces, types, enums
   - camelCase for enum values, properties, functions
4. Include JSDoc comments for complex types
5. Use `Record<K, V>` instead of `{ [key: K]: V }`
6. Place reusable types in this directory, component-specific types alongside components

## Folder Structure

- `index.ts` - Re-exports from other type files for easier imports
- `auth.ts` - Authentication related types
- `notification.ts` - (Legacy) Simple notification types (will be deprecated)
- `notification-unified.ts` - Consolidated notification types
- Other domain-specific type files 