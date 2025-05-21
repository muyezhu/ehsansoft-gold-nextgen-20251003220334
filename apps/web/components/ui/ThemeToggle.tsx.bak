"use client";

import { useTheme } from '@/lib/theme/theme-provider';
import { Sun, Moon, Laptop } from 'lucide-react';
import { useState, useRef, useEffect } from 'react';
import { LiveRegion, ScreenReaderOnly } from '@/components/ui/AccessibilityUtils';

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
  const [announcement, setAnnouncement] = useState('');
  const dropdownRef = useRef<HTMLDivElement>(null);
  
  const toggleMenu = () => setIsOpen(!isOpen);
  const closeMenu = () => setIsOpen(false);
  
  const handleThemeChange = (newTheme: 'light' | 'dark' | 'system') => {
    setTheme(newTheme);
    closeMenu();
    
    // Announce theme change to screen readers
    const themeNames = { light: 'Light', dark: 'Dark', system: 'System' };
    setAnnouncement(`Theme changed to ${themeNames[newTheme]} mode`);
  };

  // Handle keyboard navigation and close dropdown when clicking outside
  useEffect(() => {
    if (!isOpen) return;
    
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        closeMenu();
      }
    };
    
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        closeMenu();
      }
    };
    
    document.addEventListener('keydown', handleKeyDown);
    document.addEventListener('mousedown', handleClickOutside);
    
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isOpen]);

  // Simple icon variant
  if (variant === 'icon') {
    return (
      <>
        <LiveRegion>{announcement}</LiveRegion>
        <button
          onClick={() => handleThemeChange(theme === 'dark' ? 'light' : 'dark')}
          className={`p-2 rounded-full bg-background hover:bg-muted transition-colors ${className}`}
          aria-label={theme === 'dark' ? "Switch to light theme" : "Switch to dark theme"}
        >
          <ScreenReaderOnly label={theme === 'dark' ? "Light mode" : "Dark mode"} />
          {theme === 'dark' ? <Sun className="h-5 w-5" aria-hidden="true" /> : <Moon className="h-5 w-5" aria-hidden="true" />}
        </button>
      </>
    );
  }
  
  // Button variant
  if (variant === 'button') {
    return (
      <>
        <LiveRegion>{announcement}</LiveRegion>
        <button
          onClick={() => handleThemeChange(theme === 'dark' ? 'light' : 'dark')}
          className={`flex items-center gap-2 px-4 py-2 rounded-lg bg-background hover:bg-muted transition-colors ${className}`}
          aria-label={theme === 'dark' ? "Switch to light theme" : "Switch to dark theme"}
        >
          {theme === 'dark' ? (
            <>
              <Sun className="h-4 w-4" aria-hidden="true" />
              <span>روشن</span>
            </>
          ) : (
            <>
              <Moon className="h-4 w-4" aria-hidden="true" />
              <span>تاریک</span>
            </>
          )}
        </button>
      </>
    );
  }
  
  // Dropdown variant with all options
  return (
    <div className="relative" ref={dropdownRef}>
      <LiveRegion>{announcement}</LiveRegion>
      <button
        onClick={toggleMenu}
        className={`flex items-center gap-2 px-4 py-2 rounded-lg bg-background hover:bg-muted transition-colors ${className}`}
        aria-label="Select theme"
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-controls="theme-menu"
      >
        {theme === 'light' && (
          <>
            <Sun className="h-4 w-4" aria-hidden="true" />
            <span>روشن</span>
          </>
        )}
        {theme === 'dark' && (
          <>
            <Moon className="h-4 w-4" aria-hidden="true" />
            <span>تاریک</span>
          </>
        )}
        {theme === 'system' && (
          <>
            <Laptop className="h-4 w-4" aria-hidden="true" />
            <span>سیستم</span>
          </>
        )}
      </button>
      
      {isOpen && (
        <div 
          id="theme-menu"
          role="listbox"
          aria-label="Theme options"
          className="absolute z-50 top-full right-0 mt-2 py-2 w-40 bg-popover rounded-lg shadow-lg"
          tabIndex={-1}
        >
          <button
            role="option"
            aria-selected={theme === 'light'}
            onClick={() => handleThemeChange('light')}
            className={`flex items-center gap-2 w-full px-4 py-2 text-right hover:bg-muted transition-colors ${theme === 'light' ? 'bg-accent' : ''}`}
          >
            <Sun className="h-4 w-4" aria-hidden="true" />
            <span>روشن</span>
          </button>
          <button
            role="option"
            aria-selected={theme === 'dark'}
            onClick={() => handleThemeChange('dark')}
            className={`flex items-center gap-2 w-full px-4 py-2 text-right hover:bg-muted transition-colors ${theme === 'dark' ? 'bg-accent' : ''}`}
          >
            <Moon className="h-4 w-4" aria-hidden="true" />
            <span>تاریک</span>
          </button>
          <button
            role="option"
            aria-selected={theme === 'system'}
            onClick={() => handleThemeChange('system')}
            className={`flex items-center gap-2 w-full px-4 py-2 text-right hover:bg-muted transition-colors ${theme === 'system' ? 'bg-accent' : ''}`}
          >
            <Laptop className="h-4 w-4" aria-hidden="true" />
            <span>سیستم</span>
          </button>
        </div>
      )}
    </div>
  );
} 