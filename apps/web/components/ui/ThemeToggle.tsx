"use client";

import { useTheme } from '@/lib/theme/theme-provider';
import { Sun, Moon, Laptop } from 'lucide-react';
import { useState } from 'react';

interface ThemeToggleProps {
  variant?: 'icon' | 'button' | 'dropdown';
  className?: string;
}

export function ThemeToggle({ 
  variant = 'icon',
  className = ''
}: ThemeToggleProps) {
  const { theme, setTheme } = useTheme();
  const [isOpen, setIsOpen] = useState(false);
  
  const toggleMenu = () => setIsOpen(!isOpen);
  const closeMenu = () => setIsOpen(false);
  
  const handleThemeChange = (newTheme: 'light' | 'dark' | 'system') => {
    setTheme(newTheme);
    closeMenu();
  };

  // Simple icon variant
  if (variant === 'icon') {
    return (
      <button
        onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
        className={`p-2 rounded-full bg-background hover:bg-muted transition-colors ${className}`}
        aria-label="Toggle theme"
      >
        {theme === 'dark' ? (
          <Sun className="h-5 w-5" />
        ) : (
          <Moon className="h-5 w-5" />
        )}
      </button>
    );
  }
  
  // Button variant
  if (variant === 'button') {
    return (
      <button
        onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
        className={`flex items-center gap-2 px-4 py-2 rounded-lg bg-background hover:bg-muted transition-colors ${className}`}
        aria-label="Toggle theme"
      >
        {theme === 'dark' ? (
          <>
            <Sun className="h-4 w-4" />
            <span>روشن</span>
          </>
        ) : (
          <>
            <Moon className="h-4 w-4" />
            <span>تاریک</span>
          </>
        )}
      </button>
    );
  }
  
  // Dropdown variant with all options
  return (
    <div className="relative">
      <button
        onClick={toggleMenu}
        className={`flex items-center gap-2 px-4 py-2 rounded-lg bg-background hover:bg-muted transition-colors ${className}`}
        aria-label="Select theme"
        aria-haspopup="true"
        aria-expanded={isOpen}
      >
        {theme === 'light' && (
          <>
            <Sun className="h-4 w-4" />
            <span>روشن</span>
          </>
        )}
        {theme === 'dark' && (
          <>
            <Moon className="h-4 w-4" />
            <span>تاریک</span>
          </>
        )}
        {theme === 'system' && (
          <>
            <Laptop className="h-4 w-4" />
            <span>سیستم</span>
          </>
        )}
      </button>
      
      {isOpen && (
        <div className="absolute z-50 top-full right-0 mt-2 py-2 w-40 bg-popover rounded-lg shadow-lg">
          <button
            onClick={() => handleThemeChange('light')}
            className={`flex items-center gap-2 w-full px-4 py-2 text-right hover:bg-muted transition-colors ${theme === 'light' ? 'bg-accent' : ''}`}
          >
            <Sun className="h-4 w-4" />
            <span>روشن</span>
          </button>
          <button
            onClick={() => handleThemeChange('dark')}
            className={`flex items-center gap-2 w-full px-4 py-2 text-right hover:bg-muted transition-colors ${theme === 'dark' ? 'bg-accent' : ''}`}
          >
            <Moon className="h-4 w-4" />
            <span>تاریک</span>
          </button>
          <button
            onClick={() => handleThemeChange('system')}
            className={`flex items-center gap-2 w-full px-4 py-2 text-right hover:bg-muted transition-colors ${theme === 'system' ? 'bg-accent' : ''}`}
          >
            <Laptop className="h-4 w-4" />
            <span>سیستم</span>
          </button>
        </div>
      )}
    </div>
  );
} 