/**
 * A11y Audit Utility
 * 
 * This utility provides functions to check for common accessibility issues
 * in the application and can be used in development and testing.
 */

/**
 * Checks if all images have alt text
 * @returns Array of image elements without alt text
 */
export function checkImagesForAltText(): HTMLImageElement[] {
  if (typeof document === 'undefined') return [];
  
  const images = Array.from(document.querySelectorAll('img'));
  return images.filter(img => {
    const alt = img.getAttribute('alt');
    return alt === null || alt === '';
  });
}

/**
 * Checks for proper heading hierarchy
 * @returns Object with heading issues
 */
export function checkHeadingHierarchy(): {
  skippedLevels: { element: HTMLHeadingElement; level: number; previousLevel: number }[];
  noH1: boolean;
} {
  if (typeof document === 'undefined') 
    return { skippedLevels: [], noH1: true };
  
  const headings = Array.from(document.querySelectorAll('h1, h2, h3, h4, h5, h6'));
  const skippedLevels: { element: HTMLHeadingElement; level: number; previousLevel: number }[] = [];
  let previousLevel = 0;
  let hasH1 = false;

  headings.forEach(heading => {
    const level = parseInt(heading.tagName.substring(1));
    
    if (level === 1) {
      hasH1 = true;
    }
    
    // Check if we skipped a level (e.g., h1 to h3)
    if (level > previousLevel + 1 && previousLevel > 0) {
      skippedLevels.push({
        element: heading as HTMLHeadingElement,
        level,
        previousLevel
      });
    }
    
    previousLevel = level;
  });

  return {
    skippedLevels,
    noH1: !hasH1
  };
}

/**
 * Checks for elements with insufficient color contrast
 * Note: This is a basic check and may not catch all contrast issues
 * For accurate contrast checking, use tools like axe or Lighthouse
 */
export function checkColorContrast(): HTMLElement[] {
  if (typeof document === 'undefined') return [];
  
  // This is a simplified check - for accurate results use dedicated tools
  const lowContrastSelectors = [
    '.text-gray-400, .text-gray-300, .text-gray-200',
    '[style*="color: rgb(156, 163, 175)"]',
    '[style*="color: rgb(209, 213, 219)"]',
  ];
  
  const elements = Array.from(
    document.querySelectorAll(lowContrastSelectors.join(','))
  ) as HTMLElement[];
  
  return elements;
}

/**
 * Checks for interactive elements without accessible names
 */
export function checkAccessibleNames(): HTMLElement[] {
  if (typeof document === 'undefined') return [];
  
  const interactiveElements = Array.from(
    document.querySelectorAll(
      'button, a[href], [role="button"], [role="link"], [role="tab"], input, select, textarea'
    )
  ) as HTMLElement[];
  
  return interactiveElements.filter(el => {
    // Check for accessible name sources
    const hasText = (el.innerText?.trim().length ?? 0) > 0;
    const hasAriaLabel = (el.getAttribute('aria-label')?.length ?? 0) > 0;
    const hasAriaLabelledBy = el.hasAttribute('aria-labelledby');
    const hasTitle = (el.getAttribute('title')?.length ?? 0) > 0;
    
    // Special case for inputs
    if (el.tagName === 'INPUT' || el.tagName === 'SELECT' || el.tagName === 'TEXTAREA') {
      const inputId = el.getAttribute('id');
      if (inputId) {
        const associatedLabel = document.querySelector(`label[for="${inputId}"]`);
        if (associatedLabel && (associatedLabel.textContent?.trim().length ?? 0) > 0) {
          return false; // Has a label
        }
      }
      
      // Check for aria-label on input
      if (hasAriaLabel) return false;
      
      // Check for placeholder (not recommended as sole label, but check anyway)
      const input = el as HTMLInputElement;
      const hasPlaceholder = typeof input.placeholder === 'string' && input.placeholder.trim().length > 0;
      if (hasPlaceholder) return false;
      
      return true; // No accessible name found for input
    }
    
    // For other interactive elements
    return !(hasText || hasAriaLabel || hasAriaLabelledBy || hasTitle);
  });
}

/**
 * Checks for elements with ARIA roles that are missing required attributes
 */
export function checkAriaRoles(): HTMLElement[] {
  if (typeof document === 'undefined') return [];
  
  const elementsWithIssues: HTMLElement[] = [];
  
  // Check common ARIA role requirements
  const roleChecks: Record<string, string[]> = {
    'combobox': ['aria-expanded', 'aria-controls'],
    'listbox': ['aria-multiselectable'],
    'tablist': ['aria-orientation'],
    'tab': ['aria-selected'],
    'dialog': ['aria-modal', 'aria-labelledby'],
    'slider': ['aria-valuemin', 'aria-valuemax', 'aria-valuenow'],
    'checkbox': ['aria-checked'],
    'radio': ['aria-checked'],
  };
  
  // Check each role
  Object.entries(roleChecks).forEach(([role, requiredAttrs]) => {
    const elements = Array.from(
      document.querySelectorAll(`[role="${role}"]`)
    ) as HTMLElement[];
    
    elements.forEach(el => {
      const missingAttrs = requiredAttrs.filter(attr => !el.hasAttribute(attr));
      if (missingAttrs.length > 0) {
        elementsWithIssues.push(el);
      }
    });
  });
  
  return elementsWithIssues;
}

/**
 * Run all accessibility checks and return a summary
 */
export function runA11yAudit(): {
  imagesWithoutAlt: HTMLImageElement[];
  headingIssues: {
    skippedLevels: { element: HTMLHeadingElement; level: number; previousLevel: number }[];
    noH1: boolean;
  };
  lowContrastElements: HTMLElement[];
  elementsWithoutAccessibleNames: HTMLElement[];
  improperAriaRoles: HTMLElement[];
} {
  return {
    imagesWithoutAlt: checkImagesForAltText(),
    headingIssues: checkHeadingHierarchy(),
    lowContrastElements: checkColorContrast(),
    elementsWithoutAccessibleNames: checkAccessibleNames(),
    improperAriaRoles: checkAriaRoles(),
  };
} 