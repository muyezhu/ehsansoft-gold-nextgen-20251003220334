import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { Button, buttonVariants } from './button';

describe('Button Component', () => {
  it('renders with default props', () => {
    render(<Button>Click me</Button>);
    const button = screen.getByRole('button', { name: 'Click me' });
    expect(button).toBeInTheDocument();
    
    // Should have default variant and size classes
    expect(button).toHaveClass('bg-primary');
    expect(button).toHaveClass('h-9');
  });

  it('renders with custom variant', () => {
    render(<Button variant="destructive">Delete</Button>);
    const button = screen.getByRole('button', { name: 'Delete' });
    expect(button).toBeInTheDocument();
    expect(button).toHaveClass('bg-destructive');
  });

  it('renders with custom size', () => {
    render(<Button size="sm">Small</Button>);
    const button = screen.getByRole('button', { name: 'Small' });
    expect(button).toBeInTheDocument();
    expect(button).toHaveClass('h-8');
    expect(button).toHaveClass('text-xs');
  });

  it('renders with custom className', () => {
    render(<Button className="bg-blue-500">Custom</Button>);
    const button = screen.getByRole('button', { name: 'Custom' });
    expect(button).toBeInTheDocument();
    expect(button).toHaveClass('bg-blue-500');
  });

  it('can be disabled', () => {
    render(<Button disabled>Disabled</Button>);
    const button = screen.getByRole('button', { name: 'Disabled' });
    expect(button).toBeDisabled();
  });

  it('applies gold variant correctly', () => {
    render(<Button variant="gold">Gold Button</Button>);
    const button = screen.getByRole('button', { name: 'Gold Button' });
    expect(button).toBeInTheDocument();
    expect(button).toHaveClass('bg-amber-500');
    expect(button).toHaveClass('text-white');
  });

  it('passes through additional props', () => {
    render(<Button data-testid="test-button" aria-label="Test Button">Props</Button>);
    const button = screen.getByTestId('test-button');
    expect(button).toBeInTheDocument();
    expect(button).toHaveAttribute('aria-label', 'Test Button');
  });

  it('forwards ref correctly', () => {
    const ref = { current: null };
    render(<Button ref={ref}>Ref</Button>);
    expect(ref.current).not.toBeNull();
    expect(ref.current).toBeInstanceOf(HTMLButtonElement);
  });
});

describe('buttonVariants', () => {
  it('generates the correct class names for default variant and size', () => {
    const classNames = buttonVariants({});
    // Check that it contains default classes
    expect(classNames).toContain('bg-primary');
    expect(classNames).toContain('h-9');
  });

  it('generates the correct class names for custom variant and size', () => {
    const classNames = buttonVariants({ variant: 'destructive', size: 'lg' });
    expect(classNames).toContain('bg-destructive');
    expect(classNames).toContain('h-10');
  });

  it('includes additional class names', () => {
    const classNames = buttonVariants({ className: 'my-custom-class' });
    expect(classNames).toContain('my-custom-class');
  });
}); 