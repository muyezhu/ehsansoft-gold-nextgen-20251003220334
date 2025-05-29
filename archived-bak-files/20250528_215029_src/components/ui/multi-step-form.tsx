'use client';

import React, { useState, createContext, useContext, useCallback } from 'react';
import { Check, ChevronRight, CircleDot } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';

// Types
export type StepStatus = 'upcoming' | 'current' | 'completed' | 'error';

export interface Step {
  id: string;
  title: string;
  description?: string;
  optional?: boolean;
  status?: StepStatus;
}

interface MultiStepFormContextValue {
  steps: Step[];
  currentStepIndex: number;
  setCurrentStepIndex: (index: number) => void;
  isFirstStep: boolean;
  isLastStep: boolean;
  goToNextStep: () => void;
  goToPreviousStep: () => void;
  goToStep: (stepIndex: number) => void;
  completeStep: (stepIndex: number) => void;
  resetForm: () => void;
  markStepAsError: (stepIndex: number) => void;
}

// Context
const MultiStepFormContext = createContext<MultiStepFormContextValue | null>(null);

export function useMultiStepForm() {
  const context = useContext(MultiStepFormContext);
  if (!context) {
    throw new Error('useMultiStepForm must be used within a MultiStepFormProvider');
  }
  return context;
}

// Provider Props
interface MultiStepFormProviderProps {
  steps: Step[];
  initialStep?: number;
  children: React.ReactNode;
}

// Provider
export function MultiStepFormProvider({
  steps: initialSteps,
  initialStep = 0,
  children,
}: MultiStepFormProviderProps) {
  const [steps, setSteps] = useState<Step[]>(() => 
    initialSteps.map((step, index) => ({
      ...step,
      status: index === initialStep ? 'current' : index < initialStep ? 'completed' : 'upcoming',
    }))
  );
  
  const [currentStepIndex, setCurrentStepIndex] = useState(initialStep);
  
  const isFirstStep = currentStepIndex === 0;
  const isLastStep = currentStepIndex === steps.length - 1;
  
  const goToNextStep = useCallback(() => {
    if (!isLastStep) {
      completeStep(currentStepIndex);
      setCurrentStepIndex(currentStepIndex + 1);
    }
  }, [currentStepIndex, isLastStep]);
  
  const goToPreviousStep = useCallback(() => {
    if (!isFirstStep) {
      setCurrentStepIndex(currentStepIndex - 1);
    }
  }, [currentStepIndex, isFirstStep]);
  
  const goToStep = useCallback((stepIndex: number) => {
    if (stepIndex >= 0 && stepIndex < steps.length) {
      setCurrentStepIndex(stepIndex);
      
      setSteps(prevSteps => 
        prevSteps.map((step, idx) => ({
          ...step,
          status: idx === stepIndex 
            ? 'current' 
            : idx < stepIndex 
              ? 'completed' 
              : 'upcoming',
        }))
      );
    }
  }, [steps.length]);
  
  const completeStep = useCallback((stepIndex: number) => {
    setSteps(prevSteps => 
      prevSteps.map((step, idx) => ({
        ...step,
        status: idx === stepIndex 
          ? 'completed' 
          : idx === stepIndex + 1 
            ? 'current' 
            : step.status,
      }))
    );
  }, []);
  
  const markStepAsError = useCallback((stepIndex: number) => {
    setSteps(prevSteps => 
      prevSteps.map((step, idx) => ({
        ...step,
        status: idx === stepIndex ? 'error' : step.status,
      }))
    );
  }, []);
  
  const resetForm = useCallback(() => {
    setCurrentStepIndex(0);
    setSteps(initialSteps.map((step, index) => ({
      ...step,
      status: index === 0 ? 'current' : 'upcoming',
    })));
  }, [initialSteps]);
  
  const value = {
    steps,
    currentStepIndex,
    setCurrentStepIndex,
    isFirstStep,
    isLastStep,
    goToNextStep,
    goToPreviousStep,
    goToStep,
    completeStep,
    resetForm,
    markStepAsError,
  };
  
  return (
    <MultiStepFormContext.Provider value={value}>
      {children}
    </MultiStepFormContext.Provider>
  );
}

// Progress Indicator Component
interface ProgressIndicatorProps {
  orientation?: 'horizontal' | 'vertical';
  showStepNumbers?: boolean;
  clickable?: boolean;
  size?: 'small' | 'medium' | 'large';
  className?: string;
}

export function ProgressIndicator({
  orientation = 'horizontal',
  showStepNumbers = false,
  clickable = true,
  size = 'medium',
  className,
}: ProgressIndicatorProps) {
  const { steps, currentStepIndex, goToStep } = useMultiStepForm();
  
  const handleStepClick = (index: number) => {
    if (clickable) {
      // Only allow going to completed steps or the next available step
      if (steps[index].status === 'completed' || index === currentStepIndex + 1 || index === currentStepIndex) {
        goToStep(index);
      }
    }
  };
  
  const getStepSize = () => {
    switch (size) {
      case 'small': return 'h-6 w-6 text-xs';
      case 'large': return 'h-10 w-10 text-base';
      default: return 'h-8 w-8 text-sm';
    }
  };
  
  const getConnectorSize = () => {
    switch (size) {
      case 'small': return orientation === 'horizontal' ? 'w-8 h-[2px]' : 'h-8 w-[2px]';
      case 'large': return orientation === 'horizontal' ? 'w-16 h-[3px]' : 'h-16 w-[3px]';
      default: return orientation === 'horizontal' ? 'w-12 h-[2px]' : 'h-12 w-[2px]';
    }
  };
  
  const getStepIconColor = (status: StepStatus) => {
    switch (status) {
      case 'completed': return 'bg-primary text-primary-foreground';
      case 'current': return 'bg-primary/20 text-primary border-2 border-primary';
      case 'error': return 'bg-destructive text-destructive-foreground';
      default: return 'bg-muted text-muted-foreground';
    }
  };
  
  const getConnectorColor = (status: StepStatus, nextStatus: StepStatus) => {
    // If this step is completed, color the connector
    if (status === 'completed') return 'bg-primary';
    // If this is the current step and next is upcoming, fade the connector
    if (status === 'current' && nextStatus === 'upcoming') return 'bg-muted';
    // Default connector color
    return 'bg-muted';
  };
  
  const getStepIcon = (step: Step, index: number) => {
    switch (step.status) {
      case 'completed':
        return <Check className="h-4 w-4" />;
      case 'current':
        return showStepNumbers ? (index + 1) : <CircleDot className="h-4 w-4" />;
      case 'error':
        return <span className="text-sm">!</span>;
      default:
        return showStepNumbers ? (index + 1) : null;
    }
  };
  
  return (
    <div 
      className={cn(
        'flex',
        orientation === 'horizontal' ? 'flex-row items-center' : 'flex-col items-start',
        className
      )}
    >
      {steps.map((step, index) => (
        <React.Fragment key={step.id}>
          {/* Step Circle */}
          <div className="flex flex-col items-center">
            <button
              type="button"
              disabled={!clickable}
              onClick={() => handleStepClick(index)}
              className={cn(
                'rounded-full flex items-center justify-center transition-colors',
                getStepSize(),
                getStepIconColor(step.status || 'upcoming'),
                clickable && (step.status === 'completed' || index === currentStepIndex || index === currentStepIndex + 1)
                  ? 'cursor-pointer hover:ring-2 hover:ring-offset-2 hover:ring-primary/50'
                  : 'cursor-default',
              )}
              aria-current={step.status === 'current' ? 'step' : undefined}
            >
              {getStepIcon(step, index)}
            </button>
            
            {/* Step Label (for vertical orientation) */}
            {orientation === 'vertical' && (
              <div className="mt-2 ml-2">
                <div className="text-sm font-medium">{step.title}</div>
                {step.description && (
                  <div className="text-xs text-muted-foreground mt-1">{step.description}</div>
                )}
              </div>
            )}
          </div>
          
          {/* Connector Line */}
          {index < steps.length - 1 && (
            <div 
              className={cn(
                'flex-shrink-0',
                getConnectorSize(),
                getConnectorColor(step.status || 'upcoming', steps[index + 1].status || 'upcoming'),
                orientation === 'horizontal' ? 'mx-1' : 'my-1 ml-4'
              )}
            />
          )}
        </React.Fragment>
      ))}
    </div>
  );
}

// Step Content Component
interface StepContentProps {
  stepId: string;
  children: React.ReactNode;
}

export function StepContent({ stepId, children }: StepContentProps) {
  const { steps, currentStepIndex } = useMultiStepForm();
  const currentStep = steps[currentStepIndex];
  
  if (currentStep?.id !== stepId) {
    return null;
  }
  
  return <>{children}</>;
}

// Form Navigation Component
interface FormNavigationProps {
  onSubmit?: () => void;
  submitText?: string;
  nextText?: string;
  backText?: string;
  showCancel?: boolean;
  cancelText?: string;
  onCancel?: () => void;
  isSubmitting?: boolean;
  isNextDisabled?: boolean;
  showProgressText?: boolean;
  className?: string;
}

export function FormNavigation({
  onSubmit,
  submitText = 'Submit',
  nextText = 'Next',
  backText = 'Back',
  showCancel = false,
  cancelText = 'Cancel',
  onCancel,
  isSubmitting = false,
  isNextDisabled = false,
  showProgressText = true,
  className,
}: FormNavigationProps) {
  const { steps, currentStepIndex, isFirstStep, isLastStep, goToNextStep, goToPreviousStep } = useMultiStepForm();
  
  const handleNext = () => {
    goToNextStep();
  };
  
  const handleSubmit = () => {
    if (onSubmit) {
      onSubmit();
    }
  };
  
  return (
    <div className={cn('flex items-center justify-between mt-6', className)}>
      <div>
        {!isFirstStep && (
          <Button variant="outline" onClick={goToPreviousStep} disabled={isSubmitting}>
            {backText}
          </Button>
        )}
        
        {showCancel && (
          <Button 
            variant="ghost" 
            onClick={onCancel} 
            className="ml-2" 
            disabled={isSubmitting}
          >
            {cancelText}
          </Button>
        )}
      </div>
      
      <div className="flex items-center">
        {showProgressText && (
          <div className="text-sm text-muted-foreground mr-4">
            {currentStepIndex + 1} of {steps.length}
          </div>
        )}
        
        {isLastStep ? (
          <Button 
            onClick={handleSubmit} 
            disabled={isSubmitting || isNextDisabled}
            className="flex items-center"
          >
            {submitText}
          </Button>
        ) : (
          <Button 
            onClick={handleNext} 
            disabled={isSubmitting || isNextDisabled}
            className="flex items-center"
          >
            {nextText}
            <ChevronRight className="ml-2 h-4 w-4" />
          </Button>
        )}
      </div>
    </div>
  );
}

// Multi-Step Form Wrapper
interface MultiStepFormProps {
  className?: string;
  title?: string;
  description?: string;
  children: React.ReactNode;
}

export function MultiStepForm({ className, title, description, children }: MultiStepFormProps) {
  return (
    <Card className={cn('w-full', className)}>
      {(title || description) && (
        <CardHeader>
          {title && <CardTitle>{title}</CardTitle>}
          {description && <CardDescription>{description}</CardDescription>}
        </CardHeader>
      )}
      <CardContent>
        {children}
      </CardContent>
    </Card>
  );
} 