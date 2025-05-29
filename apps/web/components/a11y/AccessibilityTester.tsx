'use client';

import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { runA11yAudit } from '@/lib/utils/a11y-audit';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { AlertTriangle, CheckCircle2, X, ChevronDown, ChevronUp, InfoIcon } from 'lucide-react';

interface A11yTestResult {
  type: string;
  elements: Element[];
  description: string;
  severity: 'error' | 'warning' | 'info';
  wcagCriteria?: string;
}

/**
 * Accessibility Tester Component
 * 
 * This component runs automated accessibility tests on the current page
 * and displays the results. Only enabled in development mode.
 */
export function AccessibilityTester() {
  const [isVisible, setIsVisible] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);
  const [results, setResults] = useState<A11yTestResult[]>([]);
  const [lastRunTimestamp, setLastRunTimestamp] = useState<Date | null>(null);
  
  // Only run in development mode and client-side
  const isDev = process.env.NODE_ENV === 'development';
  
  // Run accessibility tests
  const runTests = () => {
    if (typeof document === 'undefined') return;
    
    // Get audit results
    const audit = runA11yAudit();
    const testResults: A11yTestResult[] = [];
    
    // Process images without alt text
    if (audit.imagesWithoutAlt.length > 0) {
      testResults.push({
        type: 'Images without alt text',
        elements: [...audit.imagesWithoutAlt],
        description: 'Images must have alternative text for screen readers',
        severity: 'error',
        wcagCriteria: 'WCAG 1.1.1 (Level A)'
      });
    }
    
    // Process heading hierarchy issues
    if (audit.headingIssues.skippedLevels.length > 0 || audit.headingIssues.noH1) {
      testResults.push({
        type: 'Heading hierarchy issues',
        elements: audit.headingIssues.noH1 ? [] : audit.headingIssues.skippedLevels.map(h => h.element),
        description: audit.headingIssues.noH1 
          ? 'Page is missing an H1 heading'
          : 'Heading levels should not be skipped (e.g., H2 after H4)',
        severity: 'warning',
        wcagCriteria: 'WCAG 1.3.1, 2.4.6 (Level AA)'
      });
    }
    
    // Process low contrast elements
    if (audit.lowContrastElements.length > 0) {
      testResults.push({
        type: 'Low contrast elements',
        elements: [...audit.lowContrastElements],
        description: 'Text elements should have sufficient contrast ratio',
        severity: 'warning',
        wcagCriteria: 'WCAG 1.4.3 (Level AA)'
      });
    }
    
    // Process elements without accessible names
    if (audit.elementsWithoutAccessibleNames.length > 0) {
      testResults.push({
        type: 'Missing accessible names',
        elements: [...audit.elementsWithoutAccessibleNames],
        description: 'Interactive elements must have accessible names',
        severity: 'error',
        wcagCriteria: 'WCAG 4.1.2 (Level A)'
      });
    }
    
    // Process improper ARIA roles
    if (audit.improperAriaRoles.length > 0) {
      testResults.push({
        type: 'Improper ARIA roles',
        elements: [...audit.improperAriaRoles],
        description: 'ARIA roles must be used correctly with required attributes',
        severity: 'warning',
        wcagCriteria: 'WCAG 4.1.2 (Level A)'
      });
    }
    
    setResults(testResults);
    setLastRunTimestamp(new Date());
  };
  
  // Run tests on mount and when DOM changes
  useEffect(() => {
    if (!isDev) return;
    
    // Run initial test
    runTests();
    
    // Re-run tests when DOM changes
    const observer = new MutationObserver((mutations) => {
      // Only run if there are significant changes
      const hasSignificantChanges = mutations.some(mutation => 
        mutation.type === 'childList' && mutation.addedNodes.length > 0
      );
      
      if (hasSignificantChanges) {
        runTests();
      }
    });
    
    observer.observe(document.body, { 
      childList: true, 
      subtree: true,
      attributes: true,
      attributeFilter: ['role', 'aria-*', 'alt']
    });
    
    return () => observer.disconnect();
  }, [isDev]);
  
  // Toggle visibility
  const toggleVisibility = () => {
    setIsVisible(!isVisible);
  };
  
  // Skip in production or during SSR
  if (!isDev || typeof window === 'undefined') {
    return null;
  }
  
  // Get severity counts
  const errorCount = results.filter(r => r.severity === 'error').length;
  const warningCount = results.filter(r => r.severity === 'warning').length;
  const infoCount = results.filter(r => r.severity === 'info').length;
  
  return (
    <div className="fixed bottom-4 right-4 z-50">
      {isVisible ? (
        <Card className="w-[350px] shadow-lg">
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <CardTitle className="text-lg">Accessibility Audit</CardTitle>
              <Button 
                variant="ghost" 
                size="sm" 
                className="h-7 w-7 p-0"
                onClick={toggleVisibility}
              >
                <X className="h-4 w-4" />
                <span className="sr-only">Close</span>
              </Button>
            </div>
            <CardDescription>
              {lastRunTimestamp 
                ? `Last run: ${lastRunTimestamp.toLocaleTimeString()}`
                : 'Run automated accessibility tests'
              }
            </CardDescription>
          </CardHeader>
          <CardContent className="max-h-[300px] overflow-y-auto pt-0">
            {results.length === 0 ? (
              <Alert variant="default" className="bg-green-50 border-green-200">
                <CheckCircle2 className="h-4 w-4 text-green-600" />
                <AlertTitle>No issues found</AlertTitle>
                <AlertDescription>
                  All automated accessibility checks passed.
                </AlertDescription>
              </Alert>
            ) : (
              <div className="space-y-3">
                <div className="flex items-center justify-between text-sm">
                  <div className="flex gap-2">
                    <span className="text-destructive font-medium">{errorCount} errors</span>
                    <span className="text-warning font-medium">{warningCount} warnings</span>
                  </div>
                  <Button 
                    variant="ghost" 
                    size="sm"
                    onClick={() => setIsExpanded(!isExpanded)}
                    className="h-6 px-2 text-xs"
                  >
                    {isExpanded ? (
                      <>
                        <ChevronUp className="h-3 w-3 mr-1" />
                        Collapse
                      </>
                    ) : (
                      <>
                        <ChevronDown className="h-3 w-3 mr-1" />
                        Expand
                      </>
                    )}
                  </Button>
                </div>
                
                {results.map((result, index) => (
                  <Alert 
                    key={index}
                    variant="default"
                    className={
                      result.severity === 'error' 
                        ? 'bg-red-50 border-red-200' 
                        : result.severity === 'warning'
                          ? 'bg-amber-50 border-amber-200'
                          : 'bg-blue-50 border-blue-200'
                    }
                  >
                    {result.severity === 'error' ? (
                      <AlertTriangle className="h-4 w-4 text-red-600" />
                    ) : result.severity === 'warning' ? (
                      <AlertTriangle className="h-4 w-4 text-amber-600" />
                    ) : (
                      <InfoIcon className="h-4 w-4 text-blue-600" />
                    )}
                    
                    <AlertTitle>{result.type}</AlertTitle>
                    <AlertDescription className="text-xs">
                      {result.description}
                      {result.wcagCriteria && (
                        <span className="block mt-1 text-muted-foreground">
                          {result.wcagCriteria}
                        </span>
                      )}
                      
                      {isExpanded && result.elements.length > 0 && (
                        <div className="mt-2 pt-1 border-t border-border/50">
                          <strong className="text-xs">Elements ({result.elements.length}):</strong>
                          <ul className="mt-1 text-xs pl-4 list-disc">
                            {result.elements.slice(0, 3).map((el, i) => (
                              <li key={i} className="text-muted-foreground overflow-hidden text-ellipsis">
                                {el.tagName.toLowerCase()}
                                {el.id ? `#${el.id}` : ''}
                                {(el as HTMLElement).className ? `.${(el as HTMLElement).className.split(' ')[0]}` : ''}
                              </li>
                            ))}
                            {result.elements.length > 3 && (
                              <li>...and {result.elements.length - 3} more</li>
                            )}
                          </ul>
                        </div>
                      )}
                    </AlertDescription>
                  </Alert>
                ))}
              </div>
            )}
          </CardContent>
          <CardFooter className="pt-2 pb-2 flex justify-between">
            <Button 
              variant="outline" 
              size="sm"
              onClick={runTests}
              className="text-xs"
            >
              Run Tests Again
            </Button>
            <div className="text-xs text-muted-foreground">
              Dev tool - not shown in production
            </div>
          </CardFooter>
        </Card>
      ) : (
        <Button 
          size="sm" 
          onClick={toggleVisibility}
          className={
            errorCount > 0 
              ? 'bg-destructive text-destructive-foreground hover:bg-destructive/90' 
              : warningCount > 0
                ? 'bg-warning text-warning-foreground hover:bg-warning/90'
                : 'bg-green-600 text-white hover:bg-green-700'
          }
        >
          <span className="mr-2">A11y</span>
          {errorCount > 0 ? (
            <span className="rounded-full bg-destructive-foreground/20 px-2 py-0.5 text-xs">
              {errorCount}
            </span>
          ) : warningCount > 0 ? (
            <span className="rounded-full bg-warning-foreground/20 px-2 py-0.5 text-xs">
              {warningCount}
            </span>
          ) : (
            <span className="rounded-full bg-green-100 text-green-800 px-2 py-0.5 text-xs">
              ✓
            </span>
          )}
        </Button>
      )}
    </div>
  );
} 