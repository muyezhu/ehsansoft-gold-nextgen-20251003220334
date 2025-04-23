import * as React from 'react';
import { cn } from './utils';

interface SelectProps {
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  disabled?: boolean;
  children: React.ReactNode;
}

interface SelectTriggerProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  children: React.ReactNode;
}

interface SelectContentProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
}

interface SelectItemProps extends React.HTMLAttributes<HTMLDivElement> {
  value: string;
  disabled?: boolean;
  children: React.ReactNode;
}

interface SelectValueProps {
  placeholder?: string;
  children?: React.ReactNode;
}

const SelectContext = React.createContext<{
  value: string;
  onValueChange: (value: string) => void;
  isOpen: boolean;
  setIsOpen: (open: boolean) => void;
  disabled: boolean;
}>({
  value: '',
  onValueChange: () => {},
  isOpen: false,
  setIsOpen: () => {},
  disabled: false,
});

export function Select({
  value,
  defaultValue = '',
  onValueChange,
  disabled = false,
  children,
}: SelectProps) {
  const [selectedValue, setSelectedValue] = React.useState(value !== undefined ? value : defaultValue);
  const [isOpen, setIsOpen] = React.useState(false);
  
  React.useEffect(() => {
    if (value !== undefined) {
      setSelectedValue(value);
    }
  }, [value]);
  
  const handleValueChange = React.useCallback((newValue: string) => {
    setSelectedValue(newValue);
    onValueChange?.(newValue);
    setIsOpen(false);
  }, [onValueChange]);
  
  // Close dropdown if clicking outside
  React.useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      if (isOpen) {
        setIsOpen(false);
      }
    };
    
    if (isOpen) {
      document.addEventListener('click', handleOutsideClick);
    }
    
    return () => {
      document.removeEventListener('click', handleOutsideClick);
    };
  }, [isOpen]);
  
  return (
    <SelectContext.Provider
      value={{
        value: selectedValue,
        onValueChange: handleValueChange,
        isOpen,
        setIsOpen,
        disabled
      }}
    >
      {children}
    </SelectContext.Provider>
  );
}

export function SelectTrigger({
  className,
  children,
  ...props
}: SelectTriggerProps) {
  const { isOpen, setIsOpen, value, disabled } = React.useContext(SelectContext);
  
  const handleClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (disabled) return;
    setIsOpen(!isOpen);
  };
  
  return (
    <button
      type="button"
      className={cn(
        'flex w-full items-center justify-between rounded-md border border-slate-200 bg-transparent px-3 py-2 text-sm',
        'placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-400 focus:ring-offset-2',
        disabled && 'cursor-not-allowed opacity-50',
        isOpen && 'border-slate-400',
        className
      )}
      onClick={handleClick}
      aria-expanded={isOpen}
      disabled={disabled}
      {...props}
    >
      {children}
      <svg
        xmlns="http://www.w3.org/2000/svg"
        width="24"
        height="24"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        className={cn(
          'ml-2 h-4 w-4 transition-transform',
          isOpen && 'rotate-180'
        )}
      >
        <polyline points="6 9 12 15 18 9"></polyline>
      </svg>
    </button>
  );
}

export function SelectValue({ placeholder, children }: SelectValueProps) {
  const { value } = React.useContext(SelectContext);
  
  return (
    <span className="text-sm truncate">
      {value ? children : placeholder}
    </span>
  );
}

export function SelectContent({
  className,
  children,
  ...props
}: SelectContentProps) {
  const { isOpen } = React.useContext(SelectContext);
  
  if (!isOpen) return null;
  
  return (
    <div
      className={cn(
        'absolute z-50 mt-1 max-h-60 w-full overflow-auto rounded-md bg-white py-1 shadow-lg',
        'ring-1 ring-black ring-opacity-5 focus:outline-none text-sm',
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
}

export function SelectItem({
  className,
  value,
  disabled,
  children,
  ...props
}: SelectItemProps) {
  const { value: selectedValue, onValueChange, setIsOpen } = React.useContext(SelectContext);
  const isSelected = selectedValue === value;
  
  const handleClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (disabled) return;
    onValueChange(value);
    setIsOpen(false);
  };
  
  return (
    <div
      className={cn(
        'relative flex cursor-default select-none items-center px-3 py-2',
        'hover:bg-slate-100 cursor-pointer',
        isSelected && 'bg-slate-100 font-medium text-slate-900',
        disabled && 'opacity-50 cursor-not-allowed',
        className
      )}
      onClick={handleClick}
      role="option"
      aria-selected={isSelected}
      {...props}
    >
      {children}
      {isSelected && (
        <svg
          xmlns="http://www.w3.org/2000/svg"
          width="24"
          height="24"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="ml-auto h-4 w-4"
        >
          <polyline points="20 6 9 17 4 12"></polyline>
        </svg>
      )}
    </div>
  );
} 