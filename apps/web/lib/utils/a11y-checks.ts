/**
 * Accessibility Testing Utilities
 * 
 * This file contains functions to test for common accessibility issues
 * in components during development and testing.
 */

/**
 * Check if an element has sufficient color contrast
 * Note: This is a simplified check and may not catch all contrast issues
 * 
 * @param element The HTML element to check
 * @returns Whether the element passes the check
 */
export function checkContrast(element: HTMLElement): boolean {
  // Get computed styles
  const styles = window.getComputedStyle(element);
  const backgroundColor = styles.backgroundColor;
  const color = styles.color;
  
  // Simple contrast check (requires more sophisticated algorithm for accuracy)
  const getColorBrightness = (color: string): number => {
    // Extract RGB values
    const rgb = color.match(/\d+/g);
    if (!rgb || rgb.length < 3) return 0;
    
    // Calculate relative luminance (simplified)
    const r = parseInt(rgb[0]) / 255;
    const g = parseInt(rgb[1]) / 255;
    const b = parseInt(rgb[2]) / 255;
    
    // Relative luminance formula (simplified)
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  
  const bgBrightness = getColorBrightness(backgroundColor);
  const textBrightness = getColorBrightness(color);
  
  // Calculate contrast ratio (simplified)
  const contrastRatio = Math.abs(bgBrightness - textBrightness);
  
  // WCAG AA requires at least 4.5:1 for normal text, 3:1 for large text
  return contrastRatio > 0.4; // This is a simplified threshold
}

/**
 * Check if an interactive element is keyboard accessible
 * 
 * @param element The HTML element to check
 * @returns Whether the element passes the check
 */
export function isKeyboardAccessible(element: HTMLElement): boolean {
  // Elements that should be focusable
  const interactiveElements = [
    'a', 'button', 'input', 'select', 'textarea', 'summary'
  ];
  
  // Check if element is interactive
  const isInteractive = interactiveElements.includes(element.tagName.toLowerCase()) ||
    element.getAttribute('role') === 'button' ||
    element.getAttribute('role') === 'link' ||
    element.getAttribute('tabindex') === '0';
  
  if (!isInteractive) return true; // Not interactive, so no issue
  
  // Check if element is focusable
  const tabIndex = element.getAttribute('tabindex');
  const disabled = element.hasAttribute('disabled') || element.getAttribute('aria-disabled') === 'true';
  
  return !disabled && (tabIndex !== '-1' || element.tagName.toLowerCase() === 'a');
}

/**
 * Check if an element has proper ARIA attributes
 * 
 * @param element The HTML element to check
 * @returns Object with ARIA issues
 */
export function checkAriaAttributes(element: HTMLElement): {
  missingLabels: boolean;
  invalidRole: boolean;
  missingRequiredAttributes: boolean;
} {
  const result = {
    missingLabels: false,
    invalidRole: false,
    missingRequiredAttributes: false,
  };
  
  // Check for accessible name
  if (element.tagName.toLowerCase() === 'img' && !element.getAttribute('alt')) {
    result.missingLabels = true;
  }
  
  // Check interactive elements for accessible names
  const interactiveElements = ['button', 'a', 'input', 'select', 'textarea'];
  if (interactiveElements.includes(element.tagName.toLowerCase())) {
    const hasAccessibleName = element.hasAttribute('aria-label') ||
      element.hasAttribute('aria-labelledby') ||
      (element.textContent && element.textContent.trim().length > 0);
      
    if (!hasAccessibleName) {
      result.missingLabels = true;
    }
  }
  
  // Check for valid ARIA roles
  const role = element.getAttribute('role');
  if (role) {
    const validRoles = [
      'alert', 'alertdialog', 'application', 'article', 'banner', 'button',
      'cell', 'checkbox', 'columnheader', 'combobox', 'complementary',
      'contentinfo', 'definition', 'dialog', 'directory', 'document',
      'feed', 'figure', 'form', 'grid', 'gridcell', 'group', 'heading',
      'img', 'link', 'list', 'listbox', 'listitem', 'log', 'main',
      'marquee', 'math', 'menu', 'menubar', 'menuitem', 'menuitemcheckbox',
      'menuitemradio', 'navigation', 'none', 'note', 'option', 'presentation',
      'progressbar', 'radio', 'radiogroup', 'region', 'row', 'rowgroup',
      'rowheader', 'scrollbar', 'search', 'searchbox', 'separator',
      'slider', 'spinbutton', 'status', 'switch', 'tab', 'table',
      'tablist', 'tabpanel', 'term', 'textbox', 'timer', 'toolbar',
      'tooltip', 'tree', 'treegrid', 'treeitem'
    ];
    
    if (!validRoles.includes(role)) {
      result.invalidRole = true;
    }
    
    // Check for required attributes for specific roles
    if (role === 'checkbox' || role === 'radio' || role === 'switch') {
      if (!element.hasAttribute('aria-checked')) {
        result.missingRequiredAttributes = true;
      }
    }
    
    if (role === 'combobox' || role === 'listbox') {
      if (!element.hasAttribute('aria-expanded')) {
        result.missingRequiredAttributes = true;
      }
    }
  }
  
  return result;
}

/**
 * Run a full accessibility audit on an element and its children
 * 
 * @param rootElement The root element to audit
 * @returns Audit results with issues found
 */
export function runAccessibilityAudit(rootElement: HTMLElement = document.body): {
  contrastIssues: HTMLElement[];
  keyboardIssues: HTMLElement[];
  ariaIssues: HTMLElement[];
  headingOrder: boolean;
  missingLandmarks: boolean;
} {
  const contrastIssues: HTMLElement[] = [];
  const keyboardIssues: HTMLElement[] = [];
  const ariaIssues: HTMLElement[] = [];
  
  // Check all elements recursively
  const allElements = rootElement.querySelectorAll('*');
  allElements.forEach((el) => {
    const element = el as HTMLElement;
    
    // Check contrast
    if (!checkContrast(element) && element.textContent?.trim()) {
      contrastIssues.push(element);
    }
    
    // Check keyboard accessibility
    if (!isKeyboardAccessible(element)) {
      keyboardIssues.push(element);
    }
    
    // Check ARIA attributes
    const ariaCheck = checkAriaAttributes(element);
    if (ariaCheck.missingLabels || ariaCheck.invalidRole || ariaCheck.missingRequiredAttributes) {
      ariaIssues.push(element);
    }
  });
  
  // Check heading order
  const headings = Array.from(rootElement.querySelectorAll('h1, h2, h3, h4, h5, h6'));
  let previousLevel = 0;
  let headingOrderValid = true;
  
  headings.forEach((heading) => {
    const level = parseInt(heading.tagName.substring(1));
    if (previousLevel > 0 && level > previousLevel + 1) {
      headingOrderValid = false;
    }
    previousLevel = level;
  });
  
  // Check for landmarks
  const hasMain = rootElement.querySelector('main, [role="main"]') !== null;
  const hasNav = rootElement.querySelector('nav, [role="navigation"]') !== null;
  const missingLandmarks = !hasMain || !hasNav;
  
  return {
    contrastIssues,
    keyboardIssues,
    ariaIssues,
    headingOrder: headingOrderValid,
    missingLandmarks,
  };
}

/**
 * Run a simplified accessibility audit and log results to console
 * Useful during development
 */
export function logAccessibilityIssues(): void {
  if (typeof document === 'undefined') return;
  
  const results = runAccessibilityAudit();
  
  console.group('Accessibility Audit Results');
  
  console.log(`Contrast issues: ${results.contrastIssues.length}`);
  if (results.contrastIssues.length > 0) {
    console.warn('Elements with potential contrast issues:', results.contrastIssues);
  }
  
  console.log(`Keyboard accessibility issues: ${results.keyboardIssues.length}`);
  if (results.keyboardIssues.length > 0) {
    console.warn('Elements with keyboard accessibility issues:', results.keyboardIssues);
  }
  
  console.log(`ARIA attribute issues: ${results.ariaIssues.length}`);
  if (results.ariaIssues.length > 0) {
    console.warn('Elements with ARIA issues:', results.ariaIssues);
  }
  
  console.log(`Heading order valid: ${results.headingOrder}`);
  if (!results.headingOrder) {
    console.warn('Heading levels are skipped - check heading hierarchy');
  }
  
  console.log(`Missing landmarks: ${results.missingLandmarks}`);
  if (results.missingLandmarks) {
    console.warn('Page is missing main or navigation landmarks');
  }
  
  console.groupEnd();
}

/**
 * Hook this into development mode to automatically check accessibility
 */
export function initAccessibilityChecks(): void {
  if (typeof window !== 'undefined' && process.env.NODE_ENV === 'development') {
    // Wait for DOM to be fully loaded
    window.addEventListener('DOMContentLoaded', () => {
      // Run initial check
      setTimeout(logAccessibilityIssues, 1000);
      
      // Check again after route changes (for SPA)
      const observer = new MutationObserver((mutations) => {
        let shouldCheck = false;
        
        mutations.forEach((mutation) => {
          if (mutation.type === 'childList' && mutation.addedNodes.length > 0) {
            shouldCheck = true;
          }
        });
        
        if (shouldCheck) {
          setTimeout(logAccessibilityIssues, 1000);
        }
      });
      
      // Observe changes to the body
      observer.observe(document.body, { childList: true, subtree: true });
    });
  }
} 