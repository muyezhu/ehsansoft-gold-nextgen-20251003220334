import React from 'react';
import { cn } from '../../lib/utils';

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  helperText?: string;
  error?: string;
  className?: string;
  inputClassName?: string;
  rightElement?: React.ReactNode;
  leftElement?: React.ReactNode;
}

const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ 
    label, 
    helperText, 
    error, 
    className, 
    inputClassName, 
    rightElement, 
    leftElement, 
    disabled, 
    type = 'text',
    ...props 
  }, ref) => {
    return (
      <div className={cn('w-full flex flex-col space-y-1', className)}>
        {label && (
          <label className="text-dark-400 text-sm font-medium">
            {label}
          </label>
        )}
        
        <div className="relative">
          {leftElement && (
            <div className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500">
              {leftElement}
            </div>
          )}
          
          <input
            ref={ref}
            type={type}
            disabled={disabled}
            className={cn(
              'bg-white w-full border border-[#ccc] rounded-xl h-12 px-4 focus:outline-none text-dark-400 placeholder:text-sm',
              leftElement && 'pl-10',
              rightElement && 'pr-10', 
              error && 'border-danger',
              disabled && 'opacity-70 cursor-not-allowed',
              inputClassName
            )}
            dir="ltr"
            {...props}
          />
          
          {rightElement && (
            <div className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500">
              {rightElement}
            </div>
          )}
        </div>
        
        {(helperText || error) && (
          <p className={cn("text-xs", error ? "text-danger" : "text-gray-500")}>
            {error || helperText}
          </p>
        )}
      </div>
    );
  }
);

Input.displayName = 'Input';

export default Input; 