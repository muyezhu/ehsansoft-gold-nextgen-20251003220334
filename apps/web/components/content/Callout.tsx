import React from 'react';
import { Info, AlertCircle, CheckCircle2, HelpCircle } from 'lucide-react';

type CalloutType = 'info' | 'warning' | 'success' | 'tip';

interface CalloutProps {
  children: React.ReactNode;
  type?: CalloutType;
  title?: string;
}

export function Callout({ children, type = 'info', title }: CalloutProps) {
  const getIcon = () => {
    switch (type) {
      case 'info':
        return <Info className="h-5 w-5 text-blue-500" />;
      case 'warning':
        return <AlertCircle className="h-5 w-5 text-amber-500" />;
      case 'success':
        return <CheckCircle2 className="h-5 w-5 text-green-500" />;
      case 'tip':
        return <HelpCircle className="h-5 w-5 text-purple-500" />;
      default:
        return <Info className="h-5 w-5 text-blue-500" />;
    }
  };

  const getBackgroundClass = () => {
    switch (type) {
      case 'info':
        return 'bg-blue-50 dark:bg-blue-950 border-blue-200 dark:border-blue-800';
      case 'warning':
        return 'bg-amber-50 dark:bg-amber-950 border-amber-200 dark:border-amber-800';
      case 'success':
        return 'bg-green-50 dark:bg-green-950 border-green-200 dark:border-green-800';
      case 'tip':
        return 'bg-purple-50 dark:bg-purple-950 border-purple-200 dark:border-purple-800';
      default:
        return 'bg-blue-50 dark:bg-blue-950 border-blue-200 dark:border-blue-800';
    }
  };

  const getDefaultTitle = () => {
    switch (type) {
      case 'info':
        return 'Information';
      case 'warning':
        return 'Warning';
      case 'success':
        return 'Success';
      case 'tip':
        return 'Tip';
      default:
        return 'Information';
    }
  };

  return (
    <div className={`p-4 border-l-4 rounded-r-md my-6 ${getBackgroundClass()}`}>
      <div className="flex items-start">
        <div className="flex-shrink-0 mt-0.5">
          {getIcon()}
        </div>
        <div className="ml-3">
          {(title || getDefaultTitle()) && (
            <h3 className="text-sm font-medium mb-1">
              {title || getDefaultTitle()}
            </h3>
          )}
          <div className="text-sm">
            {children}
          </div>
        </div>
      </div>
    </div>
  );
} 