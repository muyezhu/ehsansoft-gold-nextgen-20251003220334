import React from 'react';
import { Badge } from "@/components/ui/badge";
import { AppealStatus, AppealType } from './AppealTypes';

/**
 * Utility functions for displaying and formatting appeal data
 */

// Format appeal type for display
export const formatAppealType = (type: AppealType): string => {
  return type.split('_').map(word => 
    word.charAt(0).toUpperCase() + word.slice(1).toLowerCase()
  ).join(' ');
};

// Format appeal status for display
export const formatAppealStatus = (status: AppealStatus): string => {
  return status.split('_').map(word => 
    word.charAt(0).toUpperCase() + word.slice(1).toLowerCase()
  ).join(' ');
};

// Get status badge with appropriate styling
export const getStatusBadge = (status: AppealStatus) => {
  switch (status) {
    case AppealStatus.PENDING:
      return <Badge variant="outline" className="bg-yellow-100 text-yellow-800">Pending</Badge>;
    case AppealStatus.IN_REVIEW:
      return <Badge variant="outline" className="bg-blue-100 text-blue-800">In Review</Badge>;
    case AppealStatus.APPROVED:
      return <Badge variant="outline" className="bg-green-100 text-green-800">Approved</Badge>;
    case AppealStatus.REJECTED:
      return <Badge variant="outline" className="bg-red-100 text-red-800">Rejected</Badge>;
    case AppealStatus.ESCALATED:
      return <Badge variant="outline" className="bg-purple-100 text-purple-800">Escalated</Badge>;
    case AppealStatus.CLOSED:
      return <Badge variant="outline" className="bg-gray-100 text-gray-800">Closed</Badge>;
    default:
      return <Badge variant="outline">Unknown</Badge>;
  }
};

// Get type badge with appropriate styling
export const getTypeBadge = (type: AppealType) => {
  switch (type) {
    case AppealType.CONTENT_REMOVAL:
      return <Badge variant="secondary">Content Removal</Badge>;
    case AppealType.ACCOUNT_SUSPENSION:
      return <Badge variant="secondary">Account Suspension</Badge>;
    case AppealType.ACCOUNT_TERMINATION:
      return <Badge variant="secondary">Account Termination</Badge>;
    case AppealType.WARNING:
      return <Badge variant="secondary">Warning</Badge>;
    case AppealType.OTHER:
      return <Badge variant="secondary">Other</Badge>;
    default:
      return <Badge variant="secondary">Unknown</Badge>;
  }
};

// Get priority badge with appropriate styling
export const getPriorityBadge = (priority: 'low' | 'medium' | 'high') => {
  switch (priority) {
    case 'low':
      return <Badge variant="outline" className="bg-blue-100 text-blue-800">Low</Badge>;
    case 'medium':
      return <Badge variant="outline" className="bg-yellow-100 text-yellow-800">Medium</Badge>;
    case 'high':
      return <Badge variant="outline" className="bg-red-100 text-red-800">High</Badge>;
    default:
      return <Badge variant="outline">Unknown</Badge>;
  }
};

// Format date for display
export const formatDate = (date: Date | null) => {
  if (!date) return "N/A";
  
  return new Intl.DateTimeFormat('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}; 