# Shadcn UI Components

This directory contains our implementation of the [Shadcn UI](https://ui.shadcn.com/) component library, customized for the MelliGold NextGen project.

## Design System Integration

All components use our unified Tailwind color palette defined in:
- `apps/web/app/globals.css` (CSS variables)
- `apps/web/tailwind.config.js` (Tailwind theme)

## Component Conventions

### Naming
- Use kebab-case for file names (e.g., `dropdown-menu.tsx`)
- Use PascalCase for component names (e.g., `DropdownMenu`)

### Structure
Each component should:
1. Be in its own file
2. Use "use client" directive for client components
3. Use React.forwardRef where appropriate
4. Use the `cn` utility for classname merging
5. Leverage CSS variables for themability

### Creating New Components

1. **Styling**: 
   - Use HSL-based CSS variables
   - Follow the Tailwind-first approach
   - Support both light and dark modes
   - Maintain RTL compatibility

2. **Implementation**:
   - Use Radix UI primitives where available
   - Keep components accessible (proper ARIA roles, keyboard navigation)
   - Support both controlled and uncontrolled patterns

3. **Type Safety**:
   - Use proper TypeScript typing
   - Extend existing React types
   - Use `VariantProps` from class-variance-authority for component variants

## Available Components

### Layout
- `sheet.tsx` - Side panels and drawers
- `card.tsx` - Card containers with headers, content, footers

### Forms & Inputs
- `button.tsx` - Various button styles and variants
- `input.tsx` - Text inputs
- `textarea.tsx` - Multi-line text inputs
- `select.tsx` - Dropdowns and selects

### Data Display
- `avatar.tsx` - User avatars with fallbacks
- `badge.tsx` - Status indicators and labels
- `dialog.tsx` - Modal dialogs
- `notification-dialog.tsx` - Notification popups
- `dropdown-menu.tsx` - Dropdown menus

### Feedback
- `alert.tsx` - Alerts and notifications
- `toast.tsx` - Toast notifications
- `skeleton.tsx` - Loading placeholders

## Color System

Our color system is based on HSL variables with the following semantics:

- **Primary**: Gold-based brand color (`--primary`, `--primary-light`, `--primary-dark`)
- **Accent**: Complementary color for UI accents
- **Muted**: Subdued background colors
- **Feedback**: Success, warning, info, error colors
- **Semantic**: Background, foreground, border, card colors

## Adding New Components

When adding new components:

1. Reference the [Shadcn UI documentation](https://ui.shadcn.com/docs)
2. Check if we have existing similar components
3. Use our custom color system
4. Add appropriate tests
5. Update this README if adding a major component category

## Component Testing

Test components using:
```
pnpm test
```

Or for a specific component:
```
pnpm test -- -t "Button"
``` 