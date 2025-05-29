'use client';

import { Appeal, AppealStatus, AppealType, Moderator } from './AppealTypes';

/**
 * Utility for generating mock appeal data for testing and development
 */

// Common moderators list
export const mockModerators: Moderator[] = [
  { id: "mod-1", name: "John Smith" },
  { id: "mod-2", name: "Emma Johnson" },
  { id: "mod-3", name: "Michael Brown" },
  { id: "mod-4", name: "Sarah Davis" },
];

// Generate appeal reason based on type
export const generateAppealReason = (type: AppealType): string => {
  switch (type) {
    case AppealType.CONTENT_REMOVAL:
      return "My content does not violate community guidelines";
    case AppealType.ACCOUNT_SUSPENSION:
      return "My account was suspended unfairly";
    case AppealType.ACCOUNT_TERMINATION:
      return "My account termination was a mistake";
    case AppealType.WARNING:
      return "The warning was issued in error";
    default:
      return "The moderation action was incorrect";
  }
};

// Generate detailed appeal description
export const generateAppealDescription = (type: AppealType): string => {
  switch (type) {
    case AppealType.CONTENT_REMOVAL:
      return "I believe my content was removed incorrectly. The post was about [topic] and did not contain any prohibited material. I've attached a screenshot of the original content for review.";
    case AppealType.ACCOUNT_SUSPENSION:
      return "My account was suspended for allegedly violating community guidelines, but I have not posted any content that violates the terms. I've been a member in good standing for over a year.";
    case AppealType.ACCOUNT_TERMINATION:
      return "My account was terminated without clear explanation. I've never knowingly violated any terms of service and request a review of this decision.";
    case AppealType.WARNING:
      return "I received a warning for a post that I believe complies with all guidelines. The warning cited prohibited content, but my post was about [topic] which is allowed.";
    default:
      return "I'd like to appeal this moderation decision because I believe it was made in error. Please review my case.";
  }
};

// Generate a list of mock appeals
export const generateMockAppeals = (count: number = 50): Appeal[] => {
  const mockAppeals: Appeal[] = [];
  
  const statuses = Object.values(AppealStatus);
  const types = Object.values(AppealType);
  const priorities = ['low', 'medium', 'high'] as const;
  
  for (let i = 1; i <= count; i++) {
    const status = statuses[Math.floor(Math.random() * statuses.length)];
    const type = types[Math.floor(Math.random() * types.length)];
    const priority = priorities[Math.floor(Math.random() * priorities.length)];
    
    // Generate dates
    const appealDate = new Date();
    appealDate.setDate(appealDate.getDate() - Math.floor(Math.random() * 30)); // Within last 30 days
    
    const originalActionDate = new Date(appealDate);
    originalActionDate.setDate(originalActionDate.getDate() - Math.floor(Math.random() * 14) - 1); // 1-14 days before appeal
    
    let reviewDate: Date | null = null;
    if (status !== AppealStatus.PENDING) {
      reviewDate = new Date(appealDate);
      reviewDate.setDate(reviewDate.getDate() + Math.floor(Math.random() * 5) + 1); // 1-5 days after appeal
    }
    
    // Generate reviewer info if applicable
    let reviewerId: string | null = null;
    let reviewerName: string | null = null;
    let reviewNotes: string | null = null;
    let decision: string | null = null;
    
    if (status !== AppealStatus.PENDING && status !== AppealStatus.IN_REVIEW) {
      const reviewer = mockModerators[Math.floor(Math.random() * mockModerators.length)];
      reviewerId = reviewer.id;
      reviewerName = reviewer.name;
      reviewNotes = `After reviewing the appeal and the original content, I've determined that ${
        status === AppealStatus.APPROVED ? 
        "the original moderation action was not appropriate. The content does not violate our community guidelines." : 
        "the original moderation action was appropriate. The content clearly violates our community guidelines regarding prohibited content."
      }`;
      
      decision = status === AppealStatus.APPROVED ? 
        "Appeal approved. Original action reversed." : 
        "Appeal rejected. Original moderation decision stands.";
    } else if (status === AppealStatus.IN_REVIEW) {
      const reviewer = mockModerators[Math.floor(Math.random() * mockModerators.length)];
      reviewerId = reviewer.id;
      reviewerName = reviewer.name;
    }
    
    mockAppeals.push({
      id: `appeal-${i}`,
      userId: `user-${i + 100}`,
      userName: `User${i + 100}`,
      type,
      status,
      reason: generateAppealReason(type),
      description: generateAppealDescription(type),
      originalActionDate,
      originalActionId: `action-${i + 200}`,
      originalActionType: type === AppealType.CONTENT_REMOVAL ? "Content Removal" : 
        type === AppealType.ACCOUNT_SUSPENSION ? "Account Suspension" :
        type === AppealType.ACCOUNT_TERMINATION ? "Account Termination" :
        type === AppealType.WARNING ? "Warning" : "Other Action",
      appealDate,
      reviewDate,
      reviewerId,
      reviewerName,
      reviewNotes,
      decision,
      attachments: i % 3 === 0 ? [`screenshot-${i}.png`, `evidence-${i}.pdf`] : [],
      priority,
    });
  }
  
  return mockAppeals;
}; 