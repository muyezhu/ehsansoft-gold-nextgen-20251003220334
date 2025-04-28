import { screen } from '@testing-library/react';

// Screen size breakpoints for responsive testing
export const breakpoints = {
  xs: 320,
  sm: 640,
  md: 768,
  lg: 1024,
  xl: 1280,
  '2xl': 1536,
};

// Function to resize the viewport for responsive tests
export const resizeViewport = (width: number, height = 800) => {
  Object.defineProperty(window, 'innerWidth', { writable: true, configurable: true, value: width });
  Object.defineProperty(window, 'innerHeight', { writable: true, configurable: true, value: height });
  window.dispatchEvent(new Event('resize'));
};

// Test for element visibility at different screen sizes
export const testResponsiveVisibility = async (
  elementTestId: string, 
  visibleAt: Array<keyof typeof breakpoints>,
  hiddenAt: Array<keyof typeof breakpoints>
) => {
  for (const size of visibleAt) {
    resizeViewport(breakpoints[size]);
    const element = await screen.findByTestId(elementTestId);
    expect(element).toBeVisible();
  }
  
  for (const size of hiddenAt) {
    resizeViewport(breakpoints[size]);
    const element = await screen.findByTestId(elementTestId);
    expect(element).not.toBeVisible();
  }
};

// Test for RTL layout properties
export const testRTLLayout = (element: HTMLElement) => {
  const styles = window.getComputedStyle(element);
  return {
    isRTL: document.dir === 'rtl',
    textAlign: styles.textAlign,
    direction: styles.direction,
    isRightAligned: styles.textAlign === 'right' || styles.direction === 'rtl',
  };
};

// Function to check if element is keyboard navigable
export const isKeyboardNavigable = (element: HTMLElement) => {
  // Elements that should be keyboard navigable
  const navigableElements = ['a', 'button', 'input', 'select', 'textarea'];
  const tabIndex = element.getAttribute('tabindex');
  
  return (
    navigableElements.includes(element.tagName.toLowerCase()) ||
    element.hasAttribute('role') ||
    (tabIndex !== null && parseInt(tabIndex) >= 0)
  );
};

// Accessibility checker for common issues
export const checkAccessibility = (element: HTMLElement) => {
  const issues = [];
  
  // Check for alt text on images
  if (element.tagName.toLowerCase() === 'img' && !element.hasAttribute('alt')) {
    issues.push('Image is missing alt text');
  }
  
  // Check for form labels
  if (['input', 'select', 'textarea'].includes(element.tagName.toLowerCase())) {
    const id = element.getAttribute('id');
    const hasLabel = id && document.querySelector(`label[for="${id}"]`);
    const hasAriaLabel = element.hasAttribute('aria-label');
    const hasAriaLabelledBy = element.hasAttribute('aria-labelledby');
    
    if (!hasLabel && !hasAriaLabel && !hasAriaLabelledBy) {
      issues.push('Form element is missing a label');
    }
  }
  
  // Check for keyboard accessibility
  if (
    (element.tagName.toLowerCase() === 'a' || element.tagName.toLowerCase() === 'button') && 
    !isKeyboardNavigable(element)
  ) {
    issues.push('Interactive element is not keyboard navigable');
  }
  
  return {
    element,
    issues,
    hasIssues: issues.length > 0,
  };
}; 