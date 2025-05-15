"use client";

import React, { useState, useEffect, useRef, KeyboardEvent } from 'react';
import { ScreenReaderOnly } from './AccessibilityUtils';

interface MenuOption {
  id: string;
  label: string;
  icon?: React.ReactNode;
  disabled?: boolean;
}

interface KeyboardNavMenuProps {
  id: string;
  options: MenuOption[];
  onSelect: (optionId: string) => void;
  className?: string;
  title?: string;
  initialFocusIndex?: number;
  ariaLabel?: string;
}

export function KeyboardNavMenu({
  id,
  options,
  onSelect,
  className = "",
  title,
  initialFocusIndex = 0,
  ariaLabel
}: KeyboardNavMenuProps) {
  const [focusedIndex, setFocusedIndex] = useState(initialFocusIndex);
  const optionRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const menuRef = useRef<HTMLDivElement>(null);
  
  // Set up refs array
  useEffect(() => {
    optionRefs.current = optionRefs.current.slice(0, options.length);
  }, [options.length]);
  
  // Handle keyboard navigation
  const handleKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    let newIndex = focusedIndex;
    
    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        newIndex = (focusedIndex + 1) % options.length;
        break;
      case 'ArrowUp':
        e.preventDefault();
        newIndex = (focusedIndex - 1 + options.length) % options.length;
        break;
      case 'Home':
        e.preventDefault();
        newIndex = 0;
        break;
      case 'End':
        e.preventDefault();
        newIndex = options.length - 1;
        break;
      case 'Enter':
      case ' ': // Space
        e.preventDefault();
        if (!options[focusedIndex].disabled) {
          onSelect(options[focusedIndex].id);
        }
        break;
      default:
        // Handle letter navigation (first letter of options)
        if (/^[a-z0-9]$/i.test(e.key)) {
          const matchIndex = options.findIndex(
            option => option.label.toLowerCase().startsWith(e.key.toLowerCase())
          );
          if (matchIndex !== -1) {
            newIndex = matchIndex;
          }
        }
        break;
    }
    
    if (newIndex !== focusedIndex) {
      setFocusedIndex(newIndex);
      optionRefs.current[newIndex]?.focus();
    }
  };
  
  // Focus the menu item when index changes
  useEffect(() => {
    if (optionRefs.current[focusedIndex]) {
      optionRefs.current[focusedIndex]?.focus();
    }
  }, [focusedIndex]);
  
  return (
    <div 
      ref={menuRef}
      className={`outline-none ${className}`}
      role="menu"
      id={id}
      aria-label={ariaLabel || title}
      tabIndex={-1}
      onKeyDown={handleKeyDown}
    >
      {title && (
        <div 
          className="px-3 py-2 text-sm font-medium text-muted-foreground" 
          id={`${id}-title`}
        >
          {title}
        </div>
      )}
      
      <ScreenReaderOnly label="Use up and down arrow keys to navigate menu options" />
      
      <div className="py-1">
        {options.map((option, index) => (
          <button
            key={option.id}
            ref={el => optionRefs.current[index] = el}
            className={`w-full text-start flex items-center px-3 py-2 text-sm ${
              focusedIndex === index 
                ? 'bg-primary/10 text-primary' 
                : 'text-foreground hover:bg-muted'
            } ${
              option.disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'
            }`}
            role="menuitem"
            tabIndex={focusedIndex === index ? 0 : -1}
            onClick={() => !option.disabled && onSelect(option.id)}
            aria-disabled={option.disabled}
          >
            {option.icon && <span className="mr-2">{option.icon}</span>}
            {option.label}
          </button>
        ))}
      </div>
    </div>
  );
}

export default KeyboardNavMenu; 