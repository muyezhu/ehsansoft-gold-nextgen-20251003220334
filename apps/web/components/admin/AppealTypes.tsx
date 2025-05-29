// Types for appeals management system
export enum AppealStatus {
  PENDING = 'pending',
  IN_REVIEW = 'in_review',
  APPROVED = 'approved',
  REJECTED = 'rejected',
  ESCALATED = 'escalated',
  CLOSED = 'closed',
}

export enum AppealType {
  CONTENT_REMOVAL = 'content_removal',
  ACCOUNT_SUSPENSION = 'account_suspension',
  ACCOUNT_TERMINATION = 'account_termination',
  WARNING = 'warning',
  OTHER = 'other',
}

export interface Appeal {
  id: string;
  userId: string;
  userName: string;
  type: AppealType;
  status: AppealStatus;
  reason: string;
  description: string;
  originalActionDate: Date;
  originalActionId: string;
  originalActionType: string;
  appealDate: Date;
  reviewDate: Date | null;
  reviewerId: string | null;
  reviewerName: string | null;
  reviewNotes: string | null;
  decision: string | null;
  attachments: string[];
  priority: 'low' | 'medium' | 'high';
}

export interface Moderator {
  id: string;
  name: string;
}

export interface AppealManagementSystemProps {
  onAppealStatusUpdate?: (id: string, status: AppealStatus, notes: string) => void;
  onAppealAssign?: (id: string, moderatorId: string) => void;
} 