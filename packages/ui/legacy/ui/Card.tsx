import React from 'react';
import { cn } from '../../lib/utils';

interface CardProps {
  variant?: 'default' | 'success' | 'secondary' | 'outline';
  className?: string;
  children: React.ReactNode;
}

const Card: React.FC<CardProps> = ({ 
  variant = 'default', 
  className, 
  children 
}) => {
  const variants = {
    default: 'bg-white/45 border-2 border-gray-100',
    success: 'bg-success/10 border-2 border-success/15',
    secondary: 'bg-secondary/10 border-2 border-secondary/10',
    outline: 'bg-white border border-gray-200',
  };

  return (
    <div
      className={cn(
        'rounded-3xl px-4 py-3 2xl:p-6 h-full',
        variants[variant],
        className
      )}
    >
      {children}
    </div>
  );
};

export const CardHeader: React.FC<{ className?: string; children: React.ReactNode }> = ({ 
  className, 
  children 
}) => {
  return (
    <div className={cn('mb-4 flex items-center justify-between', className)}>
      {children}
    </div>
  );
};

export const CardTitle: React.FC<{ className?: string; children: React.ReactNode }> = ({ 
  className, 
  children 
}) => {
  return (
    <h3 className={cn('text-dark-400 font-medium text-lg', className)}>
      {children}
    </h3>
  );
};

export const CardContent: React.FC<{ className?: string; children: React.ReactNode }> = ({ 
  className, 
  children 
}) => {
  return (
    <div className={cn('space-y-4', className)}>
      {children}
    </div>
  );
};

export const CardFooter: React.FC<{ className?: string; children: React.ReactNode }> = ({ 
  className, 
  children 
}) => {
  return (
    <div className={cn('mt-4 flex items-center justify-between', className)}>
      {children}
    </div>
  );
};

export default Card; 