"use client"

import * as React from "react"
import * as DialogPrimitive from "@radix-ui/react-dialog"

import { cn } from "@/lib/utils"
import { createAriaId, createFocusTrap } from "@/lib/a11y-utils"

const Dialog = DialogPrimitive.Root

const DialogTrigger = DialogPrimitive.Trigger

const DialogPortal = DialogPrimitive.Portal

const DialogClose = DialogPrimitive.Close

const DialogOverlay = React.forwardRef<
  React.ElementRef<typeof DialogPrimitive.Overlay>,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Overlay>
>(({ className, ...props }, ref) => (
  <DialogPrimitive.Overlay
    ref={ref}
    className={cn(
      "fixed inset-0 z-50 bg-black/80 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0",
      className
    )}
    {...props}
  />
))
DialogOverlay.displayName = DialogPrimitive.Overlay.displayName

// Create a context to share the dialog ID between components
interface DialogContextValue {
  dialogId: string;
  titleId: string;
  descriptionId: string;
}

const DialogContext = React.createContext<DialogContextValue | null>(null);

const DialogContent = React.forwardRef<
  React.ElementRef<typeof DialogPrimitive.Content>,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Content> & {
    size?: "sm" | "md" | "lg" | "xl" | "full";
    fullHeight?: boolean;
  }
>(({ className, children, size = "md", fullHeight = false, ...props }, ref) => {
  // Size mapping
  const sizeClassMap = {
    sm: "max-w-sm",
    md: "max-w-md",
    lg: "max-w-lg",
    xl: "max-w-xl",
    full: "max-w-[calc(100%-2rem)] sm:max-w-[calc(100%-4rem)]"
  };
   
  // Generate unique IDs for this dialog instance
  const dialogId = React.useMemo(() => createAriaId('dialog'), []);
  const titleId = `${dialogId}-title`;
  const descriptionId = `${dialogId}-description`;
  
  // Create a focus trap for the dialog
  const focusTrapRef = React.useRef<{ activate: () => void; deactivate: () => void }>();
  
  // Set up focus trap when dialog opens
  React.useEffect(() => {
    focusTrapRef.current = createFocusTrap(dialogId);
    
    const onOpenChange = (open: boolean) => {
      if (open && focusTrapRef.current) {
        // Small delay to ensure the dialog is rendered before activating focus trap
        setTimeout(() => focusTrapRef.current?.activate(), 50);
      } else if (focusTrapRef.current) {
        focusTrapRef.current.deactivate();
      }
    };
    
    // Listen for dialog open/close events
    const element = document.getElementById(dialogId);
    if (element) {
      const observer = new MutationObserver((mutations) => {
        for (const mutation of mutations) {
          if (mutation.type === 'attributes' && mutation.attributeName === 'data-state') {
            const newState = element.getAttribute('data-state');
            onOpenChange(newState === 'open');
          }
        }
      });
      
      observer.observe(element, { attributes: true });
      
      return () => observer.disconnect();
    }
  }, [dialogId]);
  
  return (
    <DialogPortal>
      <DialogOverlay />
      <DialogContext.Provider value={{ dialogId, titleId, descriptionId }}>
        <DialogPrimitive.Content
          ref={ref}
          id={dialogId}
          className={cn(
            "fixed left-[50%] top-[50%] z-50 grid w-[calc(100%-2rem)] translate-x-[-50%] translate-y-[-50%] gap-4 border bg-background p-4 sm:p-6 shadow-lg duration-200",
            sizeClassMap[size],
            fullHeight && "h-[calc(100vh-4rem)] sm:h-auto sm:max-h-[calc(100vh-4rem)]",
            "data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95 data-[state=closed]:slide-out-to-left-1/2 data-[state=closed]:slide-out-to-top-[48%] data-[state=open]:slide-in-from-left-1/2 data-[state=open]:slide-in-from-top-[48%] rounded-lg",
            "overflow-y-auto",
            className
          )}
          aria-modal="true"
          role="dialog"
          aria-labelledby={titleId}
          aria-describedby={descriptionId}
          onKeyDown={(e) => {
            // Close dialog on Escape key press
            if (e.key === "Escape") {
              e.preventDefault();
              const closeButton = document.querySelector(
                `#${dialogId} [data-dialog-close="true"]`
              ) as HTMLButtonElement | null;
              closeButton?.click();
            }
          }}
          {...props}
        >
          {children}
          <DialogPrimitive.Close
            className="absolute right-4 top-4 rtl:right-auto rtl:left-4 rounded-sm opacity-70 ring-offset-background transition-opacity hover:opacity-100 focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:pointer-events-none data-[state=open]:bg-accent data-[state=open]:text-muted-foreground"
            data-dialog-close="true"
            aria-label="Close"
          >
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
              className="h-4 w-4"
            >
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
            <span className="sr-only">Close</span>
          </DialogPrimitive.Close>
        </DialogPrimitive.Content>
      </DialogContext.Provider>
    </DialogPortal>
  )
})
DialogContent.displayName = DialogPrimitive.Content.displayName

const DialogHeader = ({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) => (
  <div
    className={cn(
      "flex flex-col space-y-1.5 text-center sm:text-start rtl:sm:text-end",
      className
    )}
    {...props}
  />
)
DialogHeader.displayName = "DialogHeader"

const DialogFooter = ({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) => (
  <div
    className={cn(
      "flex flex-col-reverse sm:flex-row sm:justify-end sm:space-x-2 rtl:sm:space-x-reverse",
      className
    )}
    {...props}
  />
)
DialogFooter.displayName = "DialogFooter"

const DialogTitle = React.forwardRef<
  React.ElementRef<typeof DialogPrimitive.Title>,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Title>
>(({ className, ...props }, ref) => {
  const dialogContext = React.useContext(DialogContext);
  
  return (
    <DialogPrimitive.Title
      ref={ref}
      id={dialogContext?.titleId}
      className={cn(
        "text-lg font-semibold leading-none tracking-tight",
        className
      )}
      {...props}
    />
  )
})
DialogTitle.displayName = DialogPrimitive.Title.displayName

const DialogDescription = React.forwardRef<
  React.ElementRef<typeof DialogPrimitive.Description>,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Description>
>(({ className, ...props }, ref) => {
  const dialogContext = React.useContext(DialogContext);
  
  return (
    <DialogPrimitive.Description
      ref={ref}
      id={dialogContext?.descriptionId}
      className={cn("text-sm text-muted-foreground", className)}
      {...props}
    />
  )
})
DialogDescription.displayName = DialogPrimitive.Description.displayName

export {
  Dialog,
  DialogPortal,
  DialogOverlay,
  DialogClose,
  DialogTrigger,
  DialogContent,
  DialogHeader,
  DialogFooter,
  DialogTitle,
  DialogDescription,
} 