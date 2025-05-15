"use client";

import React, { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { A11yDialog } from '@/components/ui/A11yDialog';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { SkipLink, AccessibleIcon, FocusScope } from '@/components/ui/AccessibilityUtils';
import { LanguageSwitcher } from '@/components/ui/LanguageSwitcher';
import { initFocusVisible } from '@/lib/utils/focus-visible';
import { Info, AlertTriangle, HelpCircle, Check, Settings } from 'lucide-react';

export default function AccessibilityComponentsDemo() {
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isSecondDialogOpen, setIsSecondDialogOpen] = useState(false);
  const initialFocusRef = useRef<HTMLButtonElement>(null);
  
  // Initialize focus-visible
  useEffect(() => {
    const cleanup = initFocusVisible();
    return () => {
      if (cleanup) cleanup();
    };
  }, []);
  
  return (
    <main className="container mx-auto px-4 py-12">
      <SkipLink />
      
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-3xl font-bold mb-2">Accessibility Components</h1>
          <p className="text-muted-foreground max-w-2xl">
            This page demonstrates various accessible components including modals with focus traps, keyboard navigation, and enhanced focus styles.
          </p>
        </div>
        <LanguageSwitcher variant="button" />
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-12">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <AccessibleIcon icon={Info} label="Information" className="text-primary mr-2 h-5 w-5" />
              <span>Accessible Dialog</span>
            </CardTitle>
            <CardDescription>
              Modals with focus trapping and proper ARIA attributes
            </CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground mb-4">
              This dialog traps focus within itself, has proper keyboard support, and announces its presence to screen readers.
            </p>
          </CardContent>
          <CardFooter>
            <Button onClick={() => setIsDialogOpen(true)}>Open Dialog</Button>
          </CardFooter>
        </Card>
        
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <AccessibleIcon icon={AlertTriangle} label="Warning" className="text-amber-500 mr-2 h-5 w-5" />
              <span>Enhanced Focus Styles</span>
            </CardTitle>
            <CardDescription>
              Dynamic focus styles based on input method
            </CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground mb-4">
              Try navigating with keyboard (Tab key) to see the enhanced focus styles compared to mouse clicking.
            </p>
            <div className="flex gap-2 flex-wrap">
              <Button variant="outline">Focus Me</Button>
              <Button variant="secondary">Then Me</Button>
              <Button variant="destructive">And Me</Button>
            </div>
          </CardContent>
          <CardFooter>
            <p className="text-xs text-muted-foreground">
              Focus rings only appear when using keyboard navigation.
            </p>
          </CardFooter>
        </Card>
        
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <AccessibleIcon icon={HelpCircle} label="Help" className="text-blue-500 mr-2 h-5 w-5" />
              <span>Direction & Language Support</span>
            </CardTitle>
            <CardDescription>
              RTL layout support and language switching
            </CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground mb-4">
              The language switcher component automatically adjusts layout direction for RTL languages.
            </p>
            <div className="flex flex-col gap-3">
              <div className="flex border-start ps-3 items-center">
                <span className="rtl:flip-x me-2">→</span> 
                <span>This border and arrow adapts to RTL</span>
              </div>
              <div className="flex border-end pe-3 items-center justify-end">
                <span>This border and arrow also adapts</span>
                <span className="rtl:flip-x ms-2">→</span>
              </div>
            </div>
          </CardContent>
          <CardFooter>
            <p className="text-xs text-muted-foreground">
              Try changing the language to see RTL in action.
            </p>
          </CardFooter>
        </Card>
      </div>
      
      <div className="grid grid-cols-1 gap-6 max-w-2xl mx-auto">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <AccessibleIcon icon={Settings} label="Settings" className="text-primary mr-2 h-5 w-5" />
              <span>Advanced Dialog Demo</span>
            </CardTitle>
            <CardDescription>
              Accessible dialog with nested focus management and form controls
            </CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground mb-4">
              This example opens a more complex dialog with form elements and nested focus management.
            </p>
          </CardContent>
          <CardFooter>
            <Button onClick={() => setIsSecondDialogOpen(true)}>Open Complex Dialog</Button>
          </CardFooter>
        </Card>
      </div>
      
      {/* Simple Dialog */}
      <A11yDialog
        isOpen={isDialogOpen}
        onClose={() => setIsDialogOpen(false)}
        title="Accessible Dialog"
        description="This dialog has proper focus management and keyboard support."
        size="md"
      >
        <div className="space-y-4">
          <p>
            This dialog traps focus within it, meaning you can't tab outside of it.
            Try using Tab and Shift+Tab to navigate, or press Escape to close.
          </p>
          
          <div className="bg-muted/50 p-4 rounded-lg border">
            <h3 className="font-medium mb-2">Accessibility features:</h3>
            <ul className="list-disc list-inside space-y-1 text-sm">
              <li>Focus is trapped within the dialog</li>
              <li>Escape key closes the dialog</li>
              <li>Clicking backdrop closes the dialog</li>
              <li>Dialog is announced to screen readers</li>
              <li>Proper ARIA attributes are applied</li>
              <li>Scrolling is prevented on the background</li>
            </ul>
          </div>
          
          <div className="flex justify-end gap-3 pt-4">
            <Button variant="outline" onClick={() => setIsDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={() => setIsDialogOpen(false)}>
              Confirm
            </Button>
          </div>
        </div>
      </A11yDialog>
      
      {/* Complex Dialog */}
      <A11yDialog
        isOpen={isSecondDialogOpen}
        onClose={() => setIsSecondDialogOpen(false)}
        title="Complex Dialog Example"
        description="This dialog demonstrates more advanced accessibility features."
        size="lg"
        initialFocusRef={initialFocusRef}
      >
        <div className="space-y-6">
          <p>
            This dialog demonstrates more complex functionality, including:
          </p>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-4 bg-muted/30 rounded-lg border">
              <h3 className="font-medium mb-3">Initial Focus Control</h3>
              <p className="text-sm text-muted-foreground mb-3">
                When opened, focus is automatically set to the primary action button.
              </p>
              <Button 
                ref={initialFocusRef}
                variant="outline"
                className="w-full"
              >
                This button receives initial focus
              </Button>
            </div>
            
            <div className="p-4 bg-muted/30 rounded-lg border">
              <h3 className="font-medium mb-3">Nested Focus Scope</h3>
              <p className="text-sm text-muted-foreground mb-3">
                A separate focus trap within the dialog for complex UIs.
              </p>
              <FocusScope trapped={true}>
                <div className="border p-3 rounded-md flex flex-col gap-2">
                  <input 
                    type="text" 
                    placeholder="Focus trapped in here" 
                    className="px-3 py-1 border rounded text-sm" 
                  />
                  <button className="px-3 py-1 bg-muted text-sm rounded">Button 1</button>
                  <button className="px-3 py-1 bg-muted text-sm rounded">Button 2</button>
                </div>
              </FocusScope>
            </div>
          </div>
          
          <div className="p-4 bg-primary/5 rounded-lg border border-primary/20">
            <h3 className="font-medium mb-3 flex items-center">
              <AccessibleIcon icon={Check} label="Success" className="text-green-600 mr-2 h-5 w-5" />
              <span>Responsive & RTL Ready</span>
            </h3>
            <p className="text-sm mb-3">
              This dialog is fully responsive and supports right-to-left languages. Try changing the language to see the effect.
            </p>
            <div className="flex justify-center">
              <LanguageSwitcher variant="dropdown" />
            </div>
          </div>
          
          <div className="flex justify-end gap-3 pt-4 border-t">
            <Button 
              variant="outline" 
              onClick={() => setIsSecondDialogOpen(false)}
            >
              Close Dialog
            </Button>
            <Button 
              onClick={() => setIsSecondDialogOpen(false)}
            >
              Save Changes
            </Button>
          </div>
        </div>
      </A11yDialog>
    </main>
  );
} 