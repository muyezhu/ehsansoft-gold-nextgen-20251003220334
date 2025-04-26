// Document verification workflow states and transitions

// Document status types
export enum DocumentStatus {
  SUBMITTED = 'submitted',
  UNDER_REVIEW = 'under_review',
  NEEDS_CLARIFICATION = 'needs_clarification',
  APPROVED = 'approved',
  REJECTED = 'rejected',
  EXPIRED = 'expired',
}

// Document verification levels
export enum VerificationLevel {
  BASIC = 'basic',
  ENHANCED = 'enhanced',
  EXPERT = 'expert',
}

// Document workflow transition types
export type WorkflowTransition = {
  from: DocumentStatus;
  to: DocumentStatus;
  requiredRole: string;
  requiresNotes: boolean;
};

// Available transitions in the workflow
export const documentWorkflowTransitions: WorkflowTransition[] = [
  // Initial submission automatically sets status to SUBMITTED
  { from: DocumentStatus.SUBMITTED, to: DocumentStatus.UNDER_REVIEW, requiredRole: 'KYC_REVIEWER', requiresNotes: false },
  { from: DocumentStatus.SUBMITTED, to: DocumentStatus.APPROVED, requiredRole: 'KYC_REVIEWER', requiresNotes: false },
  { from: DocumentStatus.SUBMITTED, to: DocumentStatus.REJECTED, requiredRole: 'KYC_REVIEWER', requiresNotes: true },
  
  // Under review transitions
  { from: DocumentStatus.UNDER_REVIEW, to: DocumentStatus.NEEDS_CLARIFICATION, requiredRole: 'KYC_REVIEWER', requiresNotes: true },
  { from: DocumentStatus.UNDER_REVIEW, to: DocumentStatus.APPROVED, requiredRole: 'KYC_REVIEWER', requiresNotes: false },
  { from: DocumentStatus.UNDER_REVIEW, to: DocumentStatus.REJECTED, requiredRole: 'KYC_REVIEWER', requiresNotes: true },
  
  // Needs clarification transitions
  { from: DocumentStatus.NEEDS_CLARIFICATION, to: DocumentStatus.UNDER_REVIEW, requiredRole: 'KYC_REVIEWER', requiresNotes: false },
  { from: DocumentStatus.NEEDS_CLARIFICATION, to: DocumentStatus.APPROVED, requiredRole: 'KYC_REVIEWER', requiresNotes: false },
  { from: DocumentStatus.NEEDS_CLARIFICATION, to: DocumentStatus.REJECTED, requiredRole: 'KYC_REVIEWER', requiresNotes: true },
  
  // Expert review required for some transitions
  { from: DocumentStatus.REJECTED, to: DocumentStatus.UNDER_REVIEW, requiredRole: 'KYC_MANAGER', requiresNotes: true },
  { from: DocumentStatus.APPROVED, to: DocumentStatus.UNDER_REVIEW, requiredRole: 'KYC_MANAGER', requiresNotes: true },
  
  // Expired documents need to be resubmitted
  { from: DocumentStatus.EXPIRED, to: DocumentStatus.SUBMITTED, requiredRole: 'USER', requiresNotes: false },
];

export interface DocumentTransitionRequest {
  documentId: string;
  currentStatus: DocumentStatus;
  newStatus: DocumentStatus;
  userId: string;
  userRole: string;
  notes?: string;
}

export interface WorkflowResult {
  success: boolean;
  message: string;
  document?: any; // This would be the updated document from the database
}

export class DocumentWorkflowService {
  /**
   * Check if a transition between statuses is valid according to workflow rules
   */
  isValidTransition(
    from: DocumentStatus,
    to: DocumentStatus,
    userRole: string
  ): { valid: boolean; message: string; requiresNotes: boolean } {
    const transition = documentWorkflowTransitions.find(
      (t) => t.from === from && t.to === to
    );

    if (!transition) {
      return { 
        valid: false, 
        message: `Transition from ${from} to ${to} is not allowed.`,
        requiresNotes: false
      };
    }

    // Check if user has required role
    if (userRole !== transition.requiredRole && userRole !== 'ADMIN') {
      return { 
        valid: false, 
        message: `User does not have the required role (${transition.requiredRole}) for this action.`,
        requiresNotes: false 
      };
    }

    return { 
      valid: true, 
      message: 'Transition is valid.',
      requiresNotes: transition.requiresNotes
    };
  }

  /**
   * Process a document state transition
   */
  async processTransition(request: DocumentTransitionRequest): Promise<WorkflowResult> {
    const { documentId, currentStatus, newStatus, userId, userRole, notes } = request;
    
    // Check if transition is valid
    const validationResult = this.isValidTransition(currentStatus, newStatus, userRole);
    
    if (!validationResult.valid) {
      return {
        success: false,
        message: validationResult.message
      };
    }
    
    // Check if notes are required but not provided
    if (validationResult.requiresNotes && !notes) {
      return {
        success: false,
        message: 'Notes are required for this transition.'
      };
    }
    
    try {
      // In a real implementation, this would update the database
      // For now, we'll just return a mock success
      return {
        success: true,
        message: `Document ${documentId} successfully transitioned from ${currentStatus} to ${newStatus}`,
        document: {
          id: documentId,
          status: newStatus,
          updatedAt: new Date().toISOString(),
          updatedBy: userId,
          notes: notes
        }
      };
    } catch (error) {
      return {
        success: false,
        message: `Error processing transition: ${error instanceof Error ? error.message : 'Unknown error'}`
      };
    }
  }

  /**
   * Check what statuses are available for transition from the current status
   */
  getAvailableTransitions(currentStatus: DocumentStatus, userRole: string): DocumentStatus[] {
    return documentWorkflowTransitions
      .filter(t => t.from === currentStatus && (t.requiredRole === userRole || userRole === 'ADMIN'))
      .map(t => t.to);
  }

  /**
   * Check if notes are required for a specific transition
   */
  notesRequiredForTransition(from: DocumentStatus, to: DocumentStatus): boolean {
    const transition = documentWorkflowTransitions.find(
      t => t.from === from && t.to === to
    );
    return transition ? transition.requiresNotes : false;
  }
  
  /**
   * Automatically expire documents based on expiry date
   * This would typically be run as a scheduled job
   */
  async expireDocuments(): Promise<void> {
    // In a real implementation, this would query the database for documents 
    // with expiry dates in the past and update their status to EXPIRED
    console.log('Expiring documents based on expiry date');
  }
} 