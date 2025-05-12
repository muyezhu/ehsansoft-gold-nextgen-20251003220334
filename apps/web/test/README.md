# Testing with Vitest

This project uses Vitest for unit testing utility functions and UI components.

## Running Tests

To run tests, use the following commands:

```bash
# Run all tests
pnpm test

# Watch mode for development
pnpm test:watch

# Generate coverage report
pnpm test:coverage
```

## Coverage Requirements

We aim for 80% code coverage across:
- Lines
- Functions
- Branches
- Statements

## Test Directory Structure

Tests should be placed next to the file being tested with a `.test.ts` or `.test.tsx` extension.

Examples:
- `src/lib/utils.ts` → `src/lib/utils.test.ts`
- `src/components/ui/Button.tsx` → `src/components/ui/Button.test.tsx`

## Writing Tests

### Utility Functions

For utility functions, focus on testing:
1. Normal cases with expected inputs
2. Edge cases with unusual inputs
3. Error handling

Example:

```typescript
import { describe, it, expect } from 'vitest';
import { formatDate } from './utils';

describe('formatDate', () => {
  it('formats dates correctly', () => {
    expect(formatDate(new Date('2023-01-01'))).toMatch(/۱۴۰۱/);
  });
  
  it('handles string dates', () => {
    expect(formatDate('2023-01-01')).toMatch(/۱۴۰۱/);
  });
});
```

### React Components

For React components, test:
1. Rendering with different props
2. User interactions
3. State changes
4. Conditional rendering

Example:

```typescript
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { Button } from './Button';

describe('Button', () => {
  it('renders with children', () => {
    render(<Button>Click me</Button>);
    expect(screen.getByText('Click me')).toBeInTheDocument();
  });
  
  it('calls onClick when clicked', () => {
    const onClick = vi.fn();
    render(<Button onClick={onClick}>Click me</Button>);
    fireEvent.click(screen.getByText('Click me'));
    expect(onClick).toHaveBeenCalledTimes(1);
  });
});
```

## Mocking Dependencies

Use Vitest's mocking capabilities to mock dependencies:

```typescript
import { vi } from 'vitest';

vi.mock('next/navigation', () => ({
  useRouter: vi.fn(() => ({
    push: vi.fn(),
    back: vi.fn(),
  })),
}));
```

## GitHub Actions Integration

Tests are automatically run on pull requests and pushes to the main branch via the GitHub Actions workflow defined in `.github/workflows/vitest.yml`.

## Additional Resources

- [Vitest Documentation](https://vitest.dev/guide/)
- [React Testing Library](https://testing-library.com/docs/react-testing-library/intro/) 