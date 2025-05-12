"use client";

import React from 'react';
import { Check } from 'lucide-react';

export interface Step {
  id: string | number;
  label: string;
  description?: string;
  optional?: boolean;
}

interface StepperProps {
  steps: Step[];
  activeStep: number;
  onStepClick?: (stepIndex: number) => void;
  orientation?: 'horizontal' | 'vertical';
  className?: string;
  allowClickOnCompleted?: boolean;
}

export function Stepper({
  steps,
  activeStep,
  onStepClick,
  orientation = 'horizontal',
  className = '',
  allowClickOnCompleted = true,
}: StepperProps) {
  const isVertical = orientation === 'vertical';

  return (
    <div
      className={`
        ${isVertical ? 'flex flex-col' : 'flex flex-row items-center justify-between'}
        ${className}
      `}
    >
      {steps.map((step, index) => {
        const isActive = index === activeStep;
        const isCompleted = index < activeStep;
        const isPending = index > activeStep;
        const isClickable = (isCompleted && allowClickOnCompleted) || isActive;
        
        return (
          <React.Fragment key={step.id}>
            {/* Step item */}
            <div 
              className={`
                flex ${isVertical ? 'flex-row items-start' : 'flex-col items-center'} 
                ${isClickable && onStepClick ? 'cursor-pointer' : ''}
                ${isVertical ? 'mb-8 last:mb-0' : ''}
              `}
              onClick={() => isClickable && onStepClick && onStepClick(index)}
            >
              {/* Step number/icon */}
              <div 
                className={`
                  flex items-center justify-center w-8 h-8 rounded-full
                  ${isActive ? 'bg-blue-500 text-white' : ''}
                  ${isCompleted ? 'bg-green-500 text-white' : ''}
                  ${isPending ? 'bg-gray-200 text-gray-500' : ''}
                  ${isVertical ? 'mr-4' : 'mb-2'}
                `}
              >
                {isCompleted ? (
                  <Check size={18} />
                ) : (
                  <span>{index + 1}</span>
                )}
              </div>
              
              {/* Step content */}
              <div className={`${isVertical ? '' : 'text-center'}`}>
                <div className={`
                  font-medium
                  ${isActive ? 'text-blue-500' : ''}
                  ${isCompleted ? 'text-green-700' : ''}
                  ${isPending ? 'text-gray-500' : ''}
                `}>
                  {step.label}
                  {step.optional && (
                    <span className="ml-1 text-sm font-normal text-gray-400">
                      (Optional)
                    </span>
                  )}
                </div>
                
                {step.description && (
                  <div className="text-sm text-gray-500">
                    {step.description}
                  </div>
                )}
              </div>
            </div>
            
            {/* Connector */}
            {index < steps.length - 1 && (
              <div 
                className={`
                  ${isVertical 
                    ? 'w-px h-5 bg-gray-300 ml-4' 
                    : 'flex-1 h-px bg-gray-300 mx-2'
                  }
                  ${isCompleted ? 'bg-green-500' : ''}
                `}
              />
            )}
          </React.Fragment>
        );
      })}
    </div>
  );
} 