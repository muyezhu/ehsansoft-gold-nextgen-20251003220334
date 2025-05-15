"use client";

import React, { useState, useEffect } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { Globe } from 'lucide-react';
import { LiveRegion, AccessibleIcon } from './AccessibilityUtils';
import { KeyboardNavMenu } from './KeyboardNavMenu';
import { Button } from './button';

interface Language {
  code: string;
  name: string;
  nativeName: string;
  direction: 'ltr' | 'rtl';
}

interface LanguageSwitcherProps {
  className?: string;
  variant?: 'icon' | 'button' | 'dropdown';
}

const languages: Language[] = [
  {
    code: 'en',
    name: 'English',
    nativeName: 'English',
    direction: 'ltr'
  },
  {
    code: 'fa',
    name: 'Persian',
    nativeName: 'فارسی',
    direction: 'rtl'
  },
  {
    code: 'ar',
    name: 'Arabic',
    nativeName: 'العربية',
    direction: 'rtl'
  }
];

export function LanguageSwitcher({ 
  className = '',
  variant = 'dropdown' 
}: LanguageSwitcherProps) {
  const router = useRouter();
  const pathname = usePathname();
  const [currentLang, setCurrentLang] = useState<string>('en');
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [announcement, setAnnouncement] = useState('');
  
  // Initialize with current language from URL or localStorage
  useEffect(() => {
    const savedLang = localStorage.getItem('language') || 
                     navigator.language.split('-')[0];
    
    // Default to English if not supported
    const lang = languages.find(l => l.code === savedLang) ? savedLang : 'en';
    setCurrentLang(lang);
    applyLanguage(lang);
  }, []);
  
  const applyLanguage = (langCode: string) => {
    const newLang = languages.find(l => l.code === langCode);
    if (!newLang) return;
    
    // Store in localStorage
    localStorage.setItem('language', langCode);
    
    // Set document direction
    document.documentElement.dir = newLang.direction;
    document.documentElement.lang = langCode;
    
    // Adding lang attribute to html element
    document.documentElement.setAttribute('lang', langCode);
    
    // Optionally, set a language class on body or root element
    if (newLang.direction === 'rtl') {
      document.documentElement.classList.add('rtl');
    } else {
      document.documentElement.classList.remove('rtl');
    }
  };
  
  const changeLanguage = (langCode: string) => {
    if (langCode === currentLang) {
      setIsMenuOpen(false);
      return;
    }
    
    setCurrentLang(langCode);
    applyLanguage(langCode);
    
    // Update URL to reflect language change if needed
    // router.push(`/${langCode}${pathname.substring(3)}`, { locale: langCode });
    
    setIsMenuOpen(false);
    
    const newLang = languages.find(l => l.code === langCode);
    setAnnouncement(`Language changed to ${newLang?.name}`);
  };
  
  const getCurrentLanguage = () => {
    return languages.find(l => l.code === currentLang) || languages[0];
  };
  
  // Icon-only variant
  if (variant === 'icon') {
    return (
      <>
        <LiveRegion>{announcement}</LiveRegion>
        <Button
          variant="ghost"
          size="icon"
          className={className}
          onClick={() => setIsMenuOpen(!isMenuOpen)}
          aria-label="Change language"
          aria-expanded={isMenuOpen}
          aria-haspopup="true"
        >
          <AccessibleIcon icon={Globe} label="Change language" />
        </Button>
        
        {isMenuOpen && (
          <div className="absolute right-4 mt-2 z-50 bg-background rounded-md shadow-md border">
            <KeyboardNavMenu
              id="language-menu"
              options={languages.map(lang => ({
                id: lang.code,
                label: `${lang.nativeName} (${lang.name})`,
                icon: null
              }))}
              onSelect={changeLanguage}
              title="Select Language"
              initialFocusIndex={languages.findIndex(l => l.code === currentLang)}
            />
          </div>
        )}
      </>
    );
  }
  
  // Button variant
  if (variant === 'button') {
    return (
      <>
        <LiveRegion>{announcement}</LiveRegion>
        <div className="relative inline-block">
          <Button
            variant="outline"
            className={`flex items-center gap-2 ${className}`}
            onClick={() => setIsMenuOpen(!isMenuOpen)}
            aria-label="Change language"
            aria-expanded={isMenuOpen}
            aria-haspopup="true"
          >
            <AccessibleIcon icon={Globe} label="Change language" className="h-4 w-4" />
            <span>{getCurrentLanguage().nativeName}</span>
          </Button>
          
          {isMenuOpen && (
            <div className="absolute right-0 mt-2 z-50 min-w-[200px] bg-background rounded-md shadow-md border">
              <KeyboardNavMenu
                id="language-menu"
                options={languages.map(lang => ({
                  id: lang.code,
                  label: `${lang.nativeName} (${lang.name})`,
                  icon: null
                }))}
                onSelect={changeLanguage}
                title="Select Language"
                initialFocusIndex={languages.findIndex(l => l.code === currentLang)}
              />
            </div>
          )}
        </div>
      </>
    );
  }
  
  // Dropdown variant (default)
  return (
    <>
      <LiveRegion>{announcement}</LiveRegion>
      <div className="relative inline-block">
        <div 
          className={`flex items-center gap-2 cursor-pointer ${className}`}
          onClick={() => setIsMenuOpen(!isMenuOpen)}
          role="button"
          tabIndex={0}
          aria-label="Change language"
          aria-expanded={isMenuOpen}
          aria-haspopup="true"
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              setIsMenuOpen(!isMenuOpen);
            }
          }}
        >
          <AccessibleIcon icon={Globe} label="Change language" className="h-5 w-5" />
          <span>{getCurrentLanguage().nativeName}</span>
        </div>
        
        {isMenuOpen && (
          <div className="absolute mt-2 z-50 min-w-[200px] bg-background rounded-md shadow-md border">
            <KeyboardNavMenu
              id="language-menu"
              options={languages.map(lang => ({
                id: lang.code,
                label: `${lang.nativeName} (${lang.name})`,
                icon: null
              }))}
              onSelect={changeLanguage}
              title="Select Language"
              initialFocusIndex={languages.findIndex(l => l.code === currentLang)}
            />
          </div>
        )}
      </div>
    </>
  );
}

export default LanguageSwitcher; 