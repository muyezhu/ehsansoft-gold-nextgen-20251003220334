/**
 * Accessibility utilities for MelliGold application
 * These utilities help ensure components meet WCAG guidelines and are accessible to all users
 */

/**
 * Accessibility utilities for improved keyboard navigation, focus management,
 * and screen reader support.
 */

/**
 * Creates a unique ID for ARIA attributes
 * @param prefix - Optional prefix for the ID
 * @returns A unique ID string
 */
export function createAriaId(prefix: string = 'aria'): string {
  return `${prefix}-${Math.random().toString(36).substring(2, 9)}`;
}

/**
 * Check if the key event is an activation key (Enter or Space)
 * Use this for custom interactive elements like divs functioning as buttons
 */
export function isActivationKey(event: React.KeyboardEvent): boolean {
  return event.key === 'Enter' || event.key === ' ' || event.key === 'Spacebar';
}

/**
 * Creates an object with ARIA attributes for a form field with validation state
 */
export function getAriaAttributes(
  id: string,
  label: string,
  error?: string,
  description?: string,
  required = false
): Record<string, string | boolean> {
  const ariaAttributes: Record<string, string | boolean> = {
    'aria-labelledby': `${id}-label`,
    id,
  };

  if (error) {
    ariaAttributes['aria-invalid'] = true;
    ariaAttributes['aria-describedby'] = `${id}-error`;
  } else if (description) {
    ariaAttributes['aria-describedby'] = `${id}-description`;
  }

  if (required) {
    ariaAttributes['aria-required'] = true;
  }

  return ariaAttributes;
}

/**
 * Determines if an element should be focusable or hidden from screen readers
 * based on its visibility
 */
export function getAccessibilityAttributes(isVisible: boolean): {
  tabIndex: number;
  'aria-hidden': boolean;
} {
  return {
    tabIndex: isVisible ? 0 : -1,
    'aria-hidden': !isVisible,
  };
}

/**
 * Skips focus to main content for keyboard users
 * Call this function when the skip link is activated
 */
export function skipToContent(): void {
  const mainContent = document.getElementById('main-content');
  if (mainContent) {
    mainContent.setAttribute('tabindex', '-1');
    mainContent.focus();
    // Remove tabindex after focus to avoid persistent tab stop
    setTimeout(() => mainContent.removeAttribute('tabindex'), 1000);
  }
}

/**
 * Creates appropriate ARIA attributes for an accordion component
 */
export function getAccordionAriaAttributes(
  id: string,
  isExpanded: boolean
): Record<string, string | boolean> {
  return {
    'id': `${id}-header`,
    'aria-controls': `${id}-content`,
    'aria-expanded': isExpanded,
  };
}

/**
 * Gets the accessible label for the current page status
 */
export function getPageStatusLabel(
  isLoading: boolean,
  hasError: boolean,
  totalItems?: number,
  currentPage?: number,
  totalPages?: number
): string {
  if (isLoading) {
    return 'Loading content, please wait.';
  }

  if (hasError) {
    return 'Error loading content. Please try again.';
  }

  if (totalItems !== undefined && currentPage !== undefined && totalPages !== undefined) {
    return `Showing page ${currentPage} of ${totalPages}, with ${totalItems} total items.`;
  }

  return '';
}

/**
 * Creates a focus trap for modal dialogs and other components that need to trap focus
 * @param containerId - The ID of the container element
 * @returns An object with activate and deactivate methods
 */
export function createFocusTrap(containerId: string) {
  let activeElement: Element | null = null;
  // firstFocusableElement and lastFocusableElement are defined locally in handleKeyDown
  
  // Find all focusable elements within the container
  const getFocusableElements = () => {
    const container = document.getElementById(containerId);
    if (!container) {
      console.warn(`Focus trap container with ID "${containerId}" not found.`);
      return [];
    }
    
    const elements = Array.from(
      container.querySelectorAll(
        'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])'
      )
    ) as HTMLElement[];

    // Filter out elements that are not visible
    return elements.filter(el => {
      const style = window.getComputedStyle(el);
      // Check display, visibility, and also if the element has an offsetParent (common check for visibility)
      return style.display !== 'none' && style.visibility !== 'hidden' && el.offsetParent !== null;
    });
  };
  
  // Handle tab key to trap focus
  const handleKeyDown = (e: KeyboardEvent) => {
    if (e.key !== 'Tab') return;
    
    const focusableElements = getFocusableElements();
    if (focusableElements.length === 0) return;
    
    // Define first and last focusable elements here
    const firstFocusableElement = focusableElements[0];
    const lastFocusableElement = focusableElements[focusableElements.length - 1];
    
    // If shift + tab and focus is on first element, move to last element
    if (e.shiftKey && document.activeElement === firstFocusableElement) {
      e.preventDefault();
      lastFocusableElement.focus();
    } 
    // If tab and focus is on last element, move to first element
    else if (!e.shiftKey && document.activeElement === lastFocusableElement) {
      e.preventDefault();
      firstFocusableElement.focus();
    }
  };
  
  return {
    activate: () => {
      // Store the currently focused element to restore later
      activeElement = document.activeElement;

      // Check if container exists before proceeding
      const container = document.getElementById(containerId);
      if (!container) {
        // getFocusableElements will also warn, but this prevents listener attachment
        // and further processing if the container is gone from the start.
        console.error(`Focus trap container with ID "${containerId}" not found during activation.`);
        return;
      }
      
      // Set up the event listener
      document.addEventListener('keydown', handleKeyDown);
      
      // Focus the first focusable element
      // Re-fetch focusableElements in case DOM changed before setTimeout fires
      const focusableElementsOnActivation = getFocusableElements();
      if (focusableElementsOnActivation.length > 0) {
        const elementToFocus = focusableElementsOnActivation[0];
        setTimeout(() => {
          // Ensure the element still exists and has a focus method
          if (elementToFocus && typeof elementToFocus.focus === 'function') {
            elementToFocus.focus();
          }
        }, 0);
      }
    },
    deactivate: () => {
      // Remove the event listener
      document.removeEventListener('keydown', handleKeyDown);
      
      // Restore focus to the previously focused element
      if (activeElement instanceof HTMLElement && typeof activeElement.focus === 'function') {
        // Check if the activeElement is still in the DOM and focusable
        if (document.body.contains(activeElement)) {
          activeElement.focus();
        }
      }
    }
  };
}

/**
 * Announces a message to screen readers using an ARIA live region
 * @param message - The message to announce
 * @param ariaLive - The aria-live value (polite or assertive)
 */
export function announceToScreenReader(
  message: string,
  ariaLive: 'polite' | 'assertive' = 'polite'
) {
  // Check if we already have an announcement container
  let container = document.getElementById(`a11y-announcer-${ariaLive}`);
  
  // If not, create one
  if (!container) {
    container = document.createElement('div');
    container.id = `a11y-announcer-${ariaLive}`;
    container.setAttribute('aria-live', ariaLive);
    container.setAttribute('aria-atomic', 'true');
    container.classList.add('sr-only');
    document.body.appendChild(container);
  }
  
  // Update the content to trigger the announcement
  container.textContent = '';
  
  // Use setTimeout to ensure the DOM update is processed
  setTimeout(() => {
    container.textContent = message;
  }, 50);
  
  // Clean up after announcement (optional)
  setTimeout(() => {
    container.textContent = '';
  }, 5000);
}

/**
 * Checks if an element is visible to screen readers
 * @param element - The element to check
 * @returns True if the element is accessible to screen readers
 */
export function isScreenReaderAccessible(element: HTMLElement): boolean {
  // Get computed style
  const style = window.getComputedStyle(element);
  
  // Check if element is visually hidden but accessible to screen readers
  if (element.classList.contains('sr-only')) return true;
  
  // Check if element is hidden from all users
  if (
    style.display === 'none' || 
    style.visibility === 'hidden' ||
    element.getAttribute('aria-hidden') === 'true' ||
    element.getAttribute('hidden') !== null
  ) {
    return false;
  }
  
  return true;
}

/**
 * Enhances keyboard navigation for custom components
 * @param element - The element to enhance
 * @param options - Options for keyboard navigation
 */
export function enhanceKeyboardNavigation(
  element: HTMLElement,
  options: {
    arrowKeys?: boolean;
    homeEnd?: boolean;
    enterSpace?: boolean;
    callback?: (key: string, event: KeyboardEvent) => void;
  } = {}
) {
  const {
    arrowKeys = true,
    homeEnd = true,
    enterSpace = true,
    callback
  } = options;
  
  element.addEventListener('keydown', (event) => {
    const key = event.key;
    
    // Handle arrow keys
    if (arrowKeys && ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(key)) {
      // Default behavior can be prevented if callback returns true
      if (callback?.(key, event)) {
        event.preventDefault();
      }
    }
    
    // Handle Home/End keys
    if (homeEnd && ['Home', 'End'].includes(key)) {
      if (callback?.(key, event)) {
        event.preventDefault();
      }
    }
    
    // Handle Enter/Space keys for activation
    if (enterSpace && ['Enter', ' '].includes(key)) {
      if (callback?.(key, event)) {
        event.preventDefault();
      }
    }
  });
}

/**
 * Helper to manage focus within a group of elements
 * @param elements - Array of elements in the focus group
 * @returns Object with methods to manage focus
 */
export function createFocusGroup(elements: HTMLElement[]) {
  let currentIndex = -1;
  
  return {
    /**
     * Move focus to the next element in the group
     * @param circular - Whether to wrap around to the first element
     */
    focusNext: (circular = true) => {
      if (elements.length === 0) return;
      
      currentIndex++;
      
      if (currentIndex >= elements.length) {
        currentIndex = circular ? 0 : elements.length - 1;
      }
      
      elements[currentIndex].focus();
    },
    
    /**
     * Move focus to the previous element in the group
     * @param circular - Whether to wrap around to the last element
     */
    focusPrevious: (circular = true) => {
      if (elements.length === 0) return;
      
      currentIndex--;
      
      if (currentIndex < 0) {
        currentIndex = circular ? elements.length - 1 : 0;
      }
      
      elements[currentIndex].focus();
    },
    
    /**
     * Move focus to the first element in the group
     */
    focusFirst: () => {
      if (elements.length === 0) return;
      
      currentIndex = 0;
      elements[currentIndex].focus();
    },
    
    /**
     * Move focus to the last element in the group
     */
    focusLast: () => {
      if (elements.length === 0) return;
      
      currentIndex = elements.length - 1;
      elements[currentIndex].focus();
    },
    
    /**
     * Get the currently focused element index
     */
    getCurrentIndex: () => currentIndex,
    
    /**
     * Update the elements in the focus group
     */
    updateElements: (newElements: HTMLElement[]) => {
      elements = newElements;
      currentIndex = -1;
    }
  };
} 