export enum NotificationType {
  ACCOUNT = 'ACCOUNT',
  TRANSACTION = 'TRANSACTION',
  PRICE_ALERT = 'PRICE_ALERT',
  SYSTEM = 'SYSTEM',
  MARKETING = 'MARKETING'
}

export enum NotificationPriority {
  LOW = 'low',
  MEDIUM = 'medium',
  HIGH = 'high',
  CRITICAL = 'critical'
}

export enum NotificationStatus {
  UNREAD = 'unread',
  READ = 'read',
  ARCHIVED = 'archived'
}

export enum NotificationChannel {
  EMAIL = 'email',
  IN_APP = 'inApp',
  SMS = 'sms', // Reserved for future use
  PUSH = 'push'  // Reserved for future use
}

export interface NotificationPreferences {
  settings: {
    [NotificationType.ACCOUNT]: {
      [NotificationChannel.EMAIL]: boolean;
      [NotificationChannel.IN_APP]: boolean;
    };
    [NotificationType.TRANSACTION]: {
      [NotificationChannel.EMAIL]: boolean;
      [NotificationChannel.IN_APP]: boolean;
    };
    [NotificationType.PRICE_ALERT]: {
      [NotificationChannel.EMAIL]: boolean;
      [NotificationChannel.IN_APP]: boolean;
    };
    [NotificationType.SYSTEM]: {
      [NotificationChannel.EMAIL]: boolean;
      [NotificationChannel.IN_APP]: boolean;
    };
    [NotificationType.MARKETING]: {
      [NotificationChannel.EMAIL]: boolean;
      [NotificationChannel.IN_APP]: boolean;
    };
  };
  quietHours: {
    enabled: boolean;
    start: string; // "HH:MM" format
    end: string;   // "HH:MM" format
  };
}

export interface Notification {
  id: string;
  type: NotificationType;
  title: string;
  content: string;
  priority: NotificationPriority;
  read: boolean;
  createdAt: string;
  expiresAt?: string;
  link?: string;
  data?: Record<string, any>;
}

export interface NotificationAction {
  label: string;
  action: string;
  url?: string;
  variant?: 'default' | 'destructive' | 'outline' | 'secondary' | 'ghost' | 'link';
}

export interface NotificationsByDate {
  date: string;
  notifications: Notification[];
}

export interface NotificationStats {
  total: number;
  unread: number;
  byType: Record<NotificationType, number>;
}

export interface NotificationResponse {
  notifications: Notification[];
  stats: NotificationStats;
  cursor?: string;
}

export interface NotificationFilter {
  type?: NotificationType[];
  status?: NotificationStatus[];
  priority?: NotificationPriority[];
  startDate?: Date;
  endDate?: Date;
  limit?: number;
  cursor?: string;
} 