import * as React from 'react';
import { cn } from './utils';

interface SwitchProps extends React.HTMLAttributes<HTMLDivElement> {
  checked?: boolean;
  defaultChecked?: boolean;
  onCheckedChange?: (checked: boolean) => void;
  disabled?: boolean;
  size?: 'sm' | 'md' | 'lg';
}

export function Switch({
  checked,
  defaultChecked,
  onCheckedChange,
  disabled = false,
  size = 'md',
  className,
  ...props
}: SwitchProps) {
  const [isChecked, setIsChecked] = React.useState(checked !== undefined ? checked : defaultChecked || false);
  
  React.useEffect(() => {
    if (checked !== undefined) {
      setIsChecked(checked);
    }
  }, [checked]);
  
  const handleToggle = () => {
    if (disabled) return;
    
    const newValue = !isChecked;
    setIsChecked(newValue);
    onCheckedChange?.(newValue);
  };
  
  const sizeClasses = {
    sm: 'h-4 w-8 after:h-3 after:w-3 after:translate-x-[3px]',
    md: 'h-5 w-10 after:h-4 after:w-4 after:translate-x-[3px]',
    lg: 'h-6 w-12 after:h-5 after:w-5 after:translate-x-[3px]'
  };
  
  const activeTransform = {
    sm: 'after:translate-x-[17px]',
    md: 'after:translate-x-[21px]',
    lg: 'after:translate-x-[25px]'
  };
  
  return (
    <div
      className={cn(
        'relative inline-flex shrink-0 cursor-pointer rounded-full transition-colors duration-200 ease-in-out',
        'bg-slate-200 dark:bg-slate-700',
        isChecked && 'bg-green-500',
        disabled && 'opacity-50 cursor-not-allowed',
        sizeClasses[size],
        isChecked && activeTransform[size],
        'after:absolute after:rounded-full after:bg-white after:transition-transform after:duration-200 after:ease-in-out',
        className
      )}
      role="switch"
      aria-checked={isChecked}
      onClick={handleToggle}
      tabIndex={disabled ? -1 : 0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          handleToggle();
        }
      }}
      {...props}
    />
  );
} 