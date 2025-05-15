"use client";

/**
 * This utility enhances keyboard focus visibility by adding a 'focus-visible' class to the document
 * when the user is navigating with a keyboard, and removing it when using a mouse.
 * 
 * This helps with styling focus states differently for keyboard vs. mouse users,
 * while maintaining accessibility.
 */

export function initFocusVisible() {
  if (typeof window === 'undefined') {
    return;
  }

  let hadKeyboardEvent = true;
  let hadFocusVisibleRecently = false;
  let hadFocusVisibleRecentlyTimeout: NodeJS.Timeout | null = null;

  // Keyboard events modify the hadKeyboardEvent flag
  const handleKeyDown = (e: KeyboardEvent) => {
    hadKeyboardEvent = true;
  };

  // Pointer events reset the hadKeyboardEvent flag
  const handlePointerDown = (e: MouseEvent | PointerEvent | TouchEvent) => {
    hadKeyboardEvent = false;
  };

  // Track focus events to apply focus-visible class
  const handleFocus = (e: FocusEvent) => {
    if (hadKeyboardEvent) {
      document.body.classList.add('focus-visible');
      hadFocusVisibleRecently = true;
      
      if (hadFocusVisibleRecentlyTimeout) {
        clearTimeout(hadFocusVisibleRecentlyTimeout);
      }
    }
  };

  // Remove focus-visible on blur
  const handleBlur = (e: FocusEvent) => {
    if (hadFocusVisibleRecently) {
      document.body.classList.remove('focus-visible');
      
      hadFocusVisibleRecentlyTimeout = setTimeout(() => {
        hadFocusVisibleRecently = false;
      }, 100);
    }
  };

  // Add event listeners
  document.addEventListener('keydown', handleKeyDown, true);
  document.addEventListener('mousedown', handlePointerDown, true);
  document.addEventListener('pointerdown', handlePointerDown, true);
  document.addEventListener('touchstart', handlePointerDown, true);
  document.addEventListener('focus', handleFocus, true);
  document.addEventListener('blur', handleBlur, true);

  // Add initial class if the user is already using keyboard navigation
  if (hadKeyboardEvent) {
    document.body.classList.add('focus-visible');
  }

  // Return cleanup function
  return () => {
    document.removeEventListener('keydown', handleKeyDown, true);
    document.removeEventListener('mousedown', handlePointerDown, true);
    document.removeEventListener('pointerdown', handlePointerDown, true);
    document.removeEventListener('touchstart', handlePointerDown, true);
    document.removeEventListener('focus', handleFocus, true);
    document.removeEventListener('blur', handleBlur, true);

    if (hadFocusVisibleRecentlyTimeout) {
      clearTimeout(hadFocusVisibleRecentlyTimeout);
    }
  };
}

// CSS classes to add to tailwind:
// .focus-visible *:focus { outline: 2px solid var(--color-primary); outline-offset: 2px; } 