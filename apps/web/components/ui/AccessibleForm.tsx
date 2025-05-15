"use client";

import React, { FormEvent } from 'react';
import { LiveRegion } from './AccessibilityUtils';

interface AccessibleFormProps {
  onSubmit: (e: FormEvent<HTMLFormElement>) => void;
  children: React.ReactNode;
  id: string;
  title?: string;
  description?: string;
  className?: string;
  submitError?: string;
  submitSuccess?: string;
}

export function AccessibleForm({
  onSubmit,
  children,
  id,
  title,
  description,
  className = "",
  submitError,
  submitSuccess
}: AccessibleFormProps) {
  return (
    <div className={className}>
      {title && (
        <h2 id={`${id}-title`} className="text-xl font-semibold mb-4">{title}</h2>
      )}
      
      {description && (
        <p id={`${id}-description`} className="text-muted-foreground mb-6">{description}</p>
      )}
      
      <form 
        id={id}
        onSubmit={onSubmit}
        aria-labelledby={title ? `${id}-title` : undefined}
        aria-describedby={description ? `${id}-description` : undefined}
        noValidate
      >
        {children}
      </form>
      
      {(submitError || submitSuccess) && (
        <LiveRegion>
          {submitError ? `Error: ${submitError}` : null}
          {submitSuccess ? `Success: ${submitSuccess}` : null}
        </LiveRegion>
      )}
    </div>
  );
}

interface FormFieldProps {
  id: string;
  label: string;
  children: React.ReactNode;
  required?: boolean;
  error?: string;
  helpText?: string;
  className?: string;
}

export function FormField({
  id,
  label,
  children,
  required = false,
  error,
  helpText,
  className = ""
}: FormFieldProps) {
  return (
    <div className={`mb-4 ${className}`}>
      <label 
        htmlFor={id}
        className="block text-sm font-medium mb-1"
      >
        {label}
        {required && <span className="text-red-500 mr-1" aria-hidden="true">*</span>}
        {required && <span className="sr-only">(required)</span>}
      </label>
      
      {children}
      
      {helpText && !error && (
        <p id={`${id}-hint`} className="mt-1 text-xs text-muted-foreground">
          {helpText}
        </p>
      )}
      
      {error && (
        <p id={`${id}-error`} className="mt-1 text-xs text-red-500" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

export default { AccessibleForm, FormField }; 