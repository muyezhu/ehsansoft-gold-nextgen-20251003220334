# Next.js Directory Structure Migration

## Overview

This document outlines the migration from the dual-directory structure (`src/` and `app/`) to a consolidated structure using only the `app/` directory with supporting directories at the project root level.

## Why This Migration?

Next.js 13+ recommends using the App Router pattern with folders directly in the root `app/` directory. Our project had a duplicate structure with both:

- `src/app/*` (old pattern)
- `app/*` (new App Router pattern)

This led to confusion, duplicate code, and maintenance issues.

## Directory Structure Changes

### Before
```
apps/web/
├── app/           # New Next.js 13+ App Router pages
└── src/
    ├── app/       # Duplicate App Router pages
    ├── components/
    ├── hooks/
    ├── lib/
    ├── utils/
    ├── contexts/
    └── types/
```

### After
```
apps/web/
├── app/           # Next.js 13+ App Router pages (consolidated)
├── components/    # Moved from src/components
├── hooks/         # Moved from src/hooks
├── lib/           # Moved from src/lib
├── utils/         # Moved from src/utils
├── contexts/      # Moved from src/contexts
└── types/         # Moved from src/types
```

## Migration Process

1. The supporting directories (`components`, `hooks`, etc.) moved from `src/` to the project root
2. Files from `src/app/*` merged with `app/*` (with backups created when conflicts occurred)
3. Import paths were updated to support the new structure
4. The `src/` directory was removed after verification

## Path Aliases

All import path aliases have been updated in `tsconfig.json` to maintain compatibility:

```json
{
  "paths": {
    "@/*": ["./*"],
    "@/components/*": ["./components/*"],
    "@/lib/*": ["./lib/*"],
    "@/hooks/*": ["./hooks/*"],
    "@/utils/*": ["./utils/*"], 
    "@/contexts/*": ["./contexts/*"],
    "@/types/*": ["./types/*"]
  }
}
```

## Troubleshooting

If you encounter any issues after the migration:

- Check for `.bak` files which were created as backups during migration
- Verify import paths are correct
- Run `pnpm lint --fix` to correct import paths
- Run `pnpm build` to ensure the application builds correctly

## References

- [Next.js App Router Documentation](https://nextjs.org/docs/app)
- [Next.js Directory Structure Best Practices](https://nextjs.org/docs/app/building-your-application/routing/colocation) 