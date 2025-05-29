'use client';

import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { X } from 'lucide-react';

type TourStep = {
  title: string;
  description: string;
  target: string;
  placement?: 'top' | 'right' | 'bottom' | 'left' | 'center';
};

const TOUR_STEPS: TourStep[] = [
  {
    title: 'Welcome to Your Dashboard',
    description: 'This is your personalized dashboard. You can customize it to fit your needs.',
    target: 'body',
    placement: 'center',
  },
  {
    title: 'Edit Mode',
    description: 'Click this button to enter edit mode. In edit mode, you can move, resize, and configure your widgets.',
    target: '.edit-dashboard-button',
    placement: 'bottom',
  },
  {
    title: 'Add Widgets',
    description: 'Click here to add new widgets to your dashboard.',
    target: '.add-widget-button',
    placement: 'bottom',
  },
  {
    title: 'Widget Settings',
    description: 'Each widget has a settings button that allows you to configure its appearance and behavior.',
    target: '.widget-settings-button',
    placement: 'left',
  },
  {
    title: 'Move Widgets',
    description: 'In edit mode, you can drag widgets to rearrange them on your dashboard.',
    target: '.react-grid-item',
    placement: 'top',
  },
  {
    title: 'Resize Widgets',
    description: 'Drag the corner or edge handles to resize widgets when in edit mode.',
    target: '.react-resizable-handle',
    placement: 'right',
  },
  {
    title: "You're All Set!",
    description: 'Now you know how to customize your dashboard. Feel free to explore and make it your own!',
    target: 'body',
    placement: 'center',
  },
];

const TOUR_STORAGE_KEY = 'dashboard-tour-completed';

interface DashboardTourProps {
  onComplete?: () => void;
}

export function DashboardTour({ onComplete }: DashboardTourProps) {
  const [showTour, setShowTour] = useState(false);
  const [currentStep, setCurrentStep] = useState(0);
  const [targetElement, setTargetElement] = useState<HTMLElement | null>(null);

  useEffect(() => {
    // Check if tour has been completed before
    const tourCompleted = localStorage.getItem(TOUR_STORAGE_KEY) === 'true';
    if (!tourCompleted) {
      // Show tour after a short delay to ensure all elements are rendered
      const timer = setTimeout(() => setShowTour(true), 1000);
      return () => clearTimeout(timer);
    }
  }, []);

  useEffect(() => {
    if (!showTour) return;

    // Find target element for current step
    const step = TOUR_STEPS[currentStep];
    const element = step.target === 'body' 
      ? document.body 
      : document.querySelector(step.target) as HTMLElement;
    
    setTargetElement(element);
  }, [showTour, currentStep]);

  const handleNext = () => {
    if (currentStep < TOUR_STEPS.length - 1) {
      setCurrentStep(currentStep + 1);
    } else {
      handleComplete();
    }
  };

  const handlePrevious = () => {
    if (currentStep > 0) {
      setCurrentStep(currentStep - 1);
    }
  };

  const handleComplete = () => {
    setShowTour(false);
    localStorage.setItem(TOUR_STORAGE_KEY, 'true');
    if (onComplete) onComplete();
  };

  const handleSkip = () => {
    handleComplete();
  };

  if (!showTour) return null;

  const step = TOUR_STEPS[currentStep];
  const isFirstStep = currentStep === 0;
  const isLastStep = currentStep === TOUR_STEPS.length - 1;
  const isCentered = step.placement === 'center';

  // Calculate position for tooltip
  const getTooltipStyle = () => {
    if (!targetElement || isCentered) {
      return {
        position: 'fixed',
        top: '50%',
        left: '50%',
        transform: 'translate(-50%, -50%)',
        zIndex: 9999,
      } as React.CSSProperties;
    }

    const rect = targetElement.getBoundingClientRect();
    const tooltipWidth = 320;
    const tooltipHeight = 200;
    const margin = 12;

    let top, left;

    switch (step.placement) {
      case 'top':
        top = rect.top - tooltipHeight - margin;
        left = rect.left + rect.width / 2 - tooltipWidth / 2;
        break;
      case 'right':
        top = rect.top + rect.height / 2 - tooltipHeight / 2;
        left = rect.right + margin;
        break;
      case 'bottom':
        top = rect.bottom + margin;
        left = rect.left + rect.width / 2 - tooltipWidth / 2;
        break;
      case 'left':
        top = rect.top + rect.height / 2 - tooltipHeight / 2;
        left = rect.left - tooltipWidth - margin;
        break;
      default:
        top = rect.bottom + margin;
        left = rect.left;
    }

    // Ensure tooltip stays within viewport
    if (left < 0) left = margin;
    if (left + tooltipWidth > window.innerWidth) left = window.innerWidth - tooltipWidth - margin;
    if (top < 0) top = margin;
    if (top + tooltipHeight > window.innerHeight) top = window.innerHeight - tooltipHeight - margin;

    return {
      position: 'fixed',
      top: `${top}px`,
      left: `${left}px`,
      zIndex: 9999,
      width: `${tooltipWidth}px`,
    } as React.CSSProperties;
  };

  // Add highlight to target element
  const highlightTarget = () => {
    if (!targetElement || isCentered) return;

    // Add a subtle pulse animation to highlight the element
    targetElement.style.transition = 'box-shadow 0.3s ease-in-out';
    targetElement.style.boxShadow = '0 0 0 4px rgba(29, 78, 216, 0.5)';
    targetElement.style.zIndex = '1000';
    targetElement.style.position = 'relative';
    
    return () => {
      targetElement.style.boxShadow = '';
      targetElement.style.zIndex = '';
    };
  };

  useEffect(() => {
    const cleanup = highlightTarget();
    return () => {
      if (cleanup) cleanup();
    };
  }, [targetElement]);

  return (
    <>
      {/* Backdrop overlay */}
      <div 
        className="fixed inset-0 bg-black/50 z-50"
        onClick={handleSkip}
      />

      {/* Tour tooltip */}
      <Card style={getTooltipStyle()} className="w-80 shadow-lg">
        <CardHeader className="pb-2">
          <div className="flex justify-between items-center">
            <CardTitle className="text-lg">{step.title}</CardTitle>
            <Button variant="ghost" size="icon" onClick={handleSkip} className="h-6 w-6">
              <X className="h-4 w-4" />
            </Button>
          </div>
          <CardDescription>Step {currentStep + 1} of {TOUR_STEPS.length}</CardDescription>
        </CardHeader>
        <CardContent>
          <p>{step.description}</p>
        </CardContent>
        <CardFooter className="flex justify-between pt-0">
          <div>
            {!isFirstStep && (
              <Button variant="outline" size="sm" onClick={handlePrevious}>
                Previous
              </Button>
            )}
          </div>
          <div className="flex gap-2">
            {!isLastStep ? (
              <Button size="sm" onClick={handleNext}>
                Next
              </Button>
            ) : (
              <Button size="sm" onClick={handleComplete}>
                Finish
              </Button>
            )}
          </div>
        </CardFooter>
      </Card>
    </>
  );
} 