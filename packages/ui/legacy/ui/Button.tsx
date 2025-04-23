import React from 'react';
import { cn } from '../../lib/utils';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'outline' | 'danger';
  size?: 'sm' | 'md' | 'lg';
  isLoading?: boolean;
  fullWidth?: boolean;
  className?: string;
  children: React.ReactNode;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ 
    variant = 'primary', 
    size = 'md', 
    isLoading = false, 
    fullWidth = false,
    className, 
    children, 
    disabled, 
    ...props 
  }, ref) => {
    
    const variants = {
      primary: 'bg-success text-white hover:bg-success/90',
      secondary: 'bg-secondary/10 text-secondary hover:bg-secondary/20',
      outline: 'border border-success/15 bg-success/10 text-success hover:bg-success/20',
      danger: 'bg-danger/15 text-danger hover:bg-danger/25',
    };
    
    const sizes = {
      sm: 'text-sm py-1.5 px-3 rounded-lg',
      md: 'text-sm sm:text-base py-2 px-4 rounded-xl',
      lg: 'text-base py-3 px-6 rounded-2xl',
    };

    return (
      <button
        ref={ref}
        disabled={disabled || isLoading}
        className={cn(
          'relative font-medium transition-colors duration-200 flex items-center justify-center',
          variants[variant],
          sizes[size],
          fullWidth ? 'w-full' : '',
          (disabled || isLoading) ? 'opacity-70 cursor-not-allowed' : 'cursor-pointer',
          className
        )}
        {...props}
      >
        {isLoading && (
          <span className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2">
            <svg className="animate-spin h-4 w-4 text-current" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
            </svg>
          </span>
        )}
        <span className={isLoading ? 'opacity-0' : ''}>
          {children}
        </span>
      </button>
    );
  }
);

Button.displayName = 'Button';

export default Button; 