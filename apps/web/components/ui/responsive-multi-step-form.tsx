'use client';

import * as React from 'react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { CheckIcon, ChevronLeftIcon, ChevronRightIcon, Loader2Icon } from 'lucide-react';

export interface Step {
  id: string | number;
  title: string;
  description?: string;
  optional?: boolean;
}

interface ResponsiveMultiStepFormProps {
  steps: Step[];
  currentStep: number;
  onNext: () => void;
  onPrevious: () => void;
  onComplete?: () => void;
  isLoading?: boolean;
  isLastStepComplete?: boolean;
  className?: string;
  children: React.ReactNode;
  showStepIndicator?: boolean;
  mobileStepIndicatorType?: 'dots' | 'counter' | 'none';
}

export function ResponsiveMultiStepForm({
  steps,
  currentStep,
  onNext,
  onPrevious,
  onComplete,
  isLoading = false,
  isLastStepComplete = false,
  className,
  children,
  showStepIndicator = true,
  mobileStepIndicatorType = 'dots',
}: ResponsiveMultiStepFormProps) {
  const isFirstStep = currentStep === 0;
  const isLastStep = currentStep === steps.length - 1;
  const currentStepData = steps[currentStep];
  const showMobileIndicator = mobileStepIndicatorType !== 'none';
  
  return (
    <div className={cn('w-full flex flex-col', className)}>
      {/* Desktop step indicators */}
      {showStepIndicator && (
        <div className="hidden sm:flex items-center justify-between mb-8 relative">
          {steps.map((step, index) => {
            const isActive = currentStep === index;
            const isComplete = currentStep > index;
            
            return (
              <React.Fragment key={step.id}>
                {/* Step */}
                <div className="flex flex-col items-center">
                  <div
                    className={cn(
                      "w-8 h-8 rounded-full flex items-center justify-center border font-medium text-sm",
                      isActive && "border-primary bg-primary text-primary-foreground",
                      isComplete && "border-primary bg-primary/10 text-primary",
                      !isActive && !isComplete && "border-muted bg-muted/30 text-muted-foreground"
                    )}
                  >
                    {isComplete ? <CheckIcon className="h-4 w-4" /> : index + 1}
                  </div>
                  <div className="mt-2 text-center">
                    <p className={cn(
                      "text-sm font-medium",
                      isActive && "text-foreground",
                      isComplete && "text-primary",
                      !isActive && !isComplete && "text-muted-foreground"
                    )}>{step.title}</p>
                    {step.description && (
                      <p className="text-xs text-muted-foreground hidden md:block">{step.description}</p>
                    )}
                    {step.optional && (
                      <p className="text-xs text-muted-foreground">(Optional)</p>
                    )}
                  </div>
                </div>
                
                {/* Connector line between steps */}
                {index < steps.length - 1 && (
                  <div className={cn(
                    "flex-1 h-[2px] mx-2",
                    currentStep > index ? "bg-primary" : "bg-muted"
                  )} />
                )}
              </React.Fragment>
            );
          })}
        </div>
      )}
      
      {/* Mobile step indicator */}
      {showMobileIndicator && (
        <div className="sm:hidden mb-6">
          {mobileStepIndicatorType === 'counter' && (
            <p className="text-sm font-medium text-center text-muted-foreground">
              Step {currentStep + 1} of {steps.length}
            </p>
          )}
          
          {mobileStepIndicatorType === 'dots' && (
            <div className="flex justify-center space-x-2 rtl:space-x-reverse">
              {steps.map((_, index) => (
                <div 
                  key={index}
                  className={cn(
                    "w-2 h-2 rounded-full",
                    currentStep === index 
                      ? "bg-primary" 
                      : currentStep > index 
                        ? "bg-primary/50" 
                        : "bg-muted"
                  )}
                />
              ))}
            </div>
          )}
        </div>
      )}
      
      {/* Current step title on mobile */}
      <div className="sm:hidden mb-4">
        <h2 className="text-lg font-semibold text-center">
          {currentStepData.title}
        </h2>
        {currentStepData.description && (
          <p className="text-sm text-muted-foreground text-center mt-1">
            {currentStepData.description}
          </p>
        )}
      </div>
      
      {/* Content */}
      <div className="flex-1">
        {children}
      </div>
      
      {/* Navigation buttons */}
      <div className={cn(
        "flex items-center mt-8 pt-4 border-t", 
        isFirstStep ? "justify-end" : "justify-between"
      )}>
        {!isFirstStep && (
          <Button
            variant="outline"
            onClick={onPrevious}
            disabled={isLoading}
            className="flex items-center gap-2"
          >
            <ChevronLeftIcon className="rtl:rotate-180 h-4 w-4" />
            <span className="hidden xs:inline">Previous</span>
          </Button>
        )}
        
        <Button
          onClick={isLastStep ? onComplete : onNext}
          disabled={isLoading || (isLastStep && !isLastStepComplete)}
          className="flex items-center gap-2"
        >
          {isLoading ? (
            <>
              <Loader2Icon className="h-4 w-4 animate-spin" />
              <span>Loading...</span>
            </>
          ) : isLastStep ? (
            <>
              <span>Complete</span>
              <CheckIcon className="h-4 w-4" />
            </>
          ) : (
            <>
              <span className="hidden xs:inline">Next</span>
              <ChevronRightIcon className="rtl:rotate-180 h-4 w-4" />
            </>
          )}
        </Button>
      </div>
    </div>
  );
} 