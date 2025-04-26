import prisma from '../lib/prisma';
import { CacheService } from './cache.service';

export interface WidgetConfig {
  id: string;
  type: string;
  title: string;
  size: 'small' | 'medium' | 'large';
  position: { x: number; y: number };
  settings: Record<string, any>;
}

export interface DashboardConfig {
  userId: string;
  widgets: WidgetConfig[];
}

/**
 * Service for managing admin dashboard widgets
 */
export class AdminWidgetsService {
  private cacheService: CacheService;
  
  constructor() {
    this.cacheService = new CacheService({
      prefix: 'admin:dashboard:',
      ttl: 3600, // 1 hour
    });
  }
  
  /**
   * Get dashboard configuration for a user
   * @param userId User ID
   * @returns Dashboard configuration with widgets
   */
  async getDashboardConfig(userId: string): Promise<DashboardConfig> {
    const cacheKey = `config:${userId}`;
    
    return this.cacheService.remember(cacheKey, async () => {
      const user = await prisma.user.findUnique({
        where: { id: userId },
        include: { adminDashboardSettings: true }
      });
      
      if (!user || !user.adminDashboardSettings) {
        // Return default dashboard if not configured
        return {
          userId,
          widgets: this.getDefaultWidgets()
        };
      }
      
      return {
        userId,
        widgets: JSON.parse(user.adminDashboardSettings.widgetsConfig)
      };
    });
  }
  
  /**
   * Save dashboard configuration
   * @param userId User ID
   * @param widgets Widget configurations
   * @returns Updated dashboard configuration
   */
  async saveDashboardConfig(userId: string, widgets: WidgetConfig[]): Promise<DashboardConfig> {
    await prisma.adminDashboardSettings.upsert({
      where: { userId },
      create: {
        userId,
        widgetsConfig: JSON.stringify(widgets)
      },
      update: {
        widgetsConfig: JSON.stringify(widgets)
      }
    });
    
    // Invalidate cache
    const cacheKey = `config:${userId}`;
    await this.cacheService.delete(cacheKey);
    
    return { userId, widgets };
  }
  
  /**
   * Get default widgets configuration
   * @returns Array of default widget configurations
   */
  getDefaultWidgets(): WidgetConfig[] {
    return [
      {
        id: 'recent-orders',
        type: 'ordersWidget',
        title: 'Recent Orders',
        size: 'medium',
        position: { x: 0, y: 0 },
        settings: { limit: 5, refreshInterval: 30 }
      },
      {
        id: 'user-stats',
        type: 'userStatsWidget',
        title: 'User Statistics',
        size: 'small',
        position: { x: 1, y: 0 },
        settings: { period: 'today' }
      },
      {
        id: 'system-health',
        type: 'systemHealthWidget',
        title: 'System Health',
        size: 'small',
        position: { x: 1, y: 1 },
        settings: { showDetails: true }
      },
      {
        id: 'revenue-chart',
        type: 'revenueChartWidget',
        title: 'Revenue Overview',
        size: 'large',
        position: { x: 0, y: 1 },
        settings: { period: 'week', chartType: 'line' }
      }
    ];
  }
  
  /**
   * Get available widget types and their schemas
   * @returns Array of widget type definitions
   */
  async getAvailableWidgets(): Promise<any[]> {
    return this.cacheService.remember('available-widgets', async () => {
      return [
        {
          type: 'ordersWidget',
          title: 'Orders Widget',
          description: 'Shows recent orders with status',
          availableSizes: ['small', 'medium', 'large'],
          schema: {
            limit: { type: 'number', default: 5, min: 1, max: 50 },
            refreshInterval: { type: 'number', default: 30, min: 10, max: 300 },
            showStatus: { type: 'boolean', default: true }
          }
        },
        {
          type: 'userStatsWidget',
          title: 'User Statistics',
          description: 'Shows user registration and activity statistics',
          availableSizes: ['small', 'medium'],
          schema: {
            period: { 
              type: 'select', 
              default: 'today', 
              options: ['today', 'yesterday', 'week', 'month'] 
            },
            showChart: { type: 'boolean', default: true }
          }
        },
        {
          type: 'systemHealthWidget',
          title: 'System Health',
          description: 'Shows system health metrics',
          availableSizes: ['small', 'medium'],
          schema: {
            showDetails: { type: 'boolean', default: true },
            refreshInterval: { type: 'number', default: 60, min: 30, max: 300 }
          }
        },
        {
          type: 'revenueChartWidget',
          title: 'Revenue Overview',
          description: 'Shows revenue trends over time',
          availableSizes: ['medium', 'large'],
          schema: {
            period: { 
              type: 'select', 
              default: 'week', 
              options: ['day', 'week', 'month', 'quarter', 'year'] 
            },
            chartType: { 
              type: 'select', 
              default: 'line', 
              options: ['line', 'bar', 'area'] 
            }
          }
        },
        {
          type: 'kycStatusWidget',
          title: 'KYC Verification Status',
          description: 'Shows KYC verification status overview',
          availableSizes: ['small', 'medium'],
          schema: {
            showPending: { type: 'boolean', default: true },
            showRejected: { type: 'boolean', default: true },
            limit: { type: 'number', default: 5, min: 1, max: 20 }
          }
        }
      ];
    });
  }
  
  /**
   * Get data for a specific widget
   * @param userId User ID
   * @param widgetType Widget type
   * @param settings Widget settings
   * @returns Widget-specific data
   */
  async getWidgetData(userId: string, widgetType: string, settings: any): Promise<any> {
    // Different data fetching logic based on widget type
    switch (widgetType) {
      case 'ordersWidget':
        return this.getOrdersWidgetData(settings);
      case 'userStatsWidget':
        return this.getUserStatsWidgetData(settings);
      case 'systemHealthWidget':
        return this.getSystemHealthWidgetData(settings);
      case 'revenueChartWidget':
        return this.getRevenueChartWidgetData(settings);
      case 'kycStatusWidget':
        return this.getKycStatusWidgetData(settings);
      default:
        throw new Error(`Widget type "${widgetType}" not supported`);
    }
  }
  
  /**
   * Get data for orders widget
   * @param settings Widget settings
   * @returns Orders data
   */
  private async getOrdersWidgetData(settings: any): Promise<any> {
    const limit = settings?.limit || 5;
    
    // This would normally hit the orders service or database
    // For now, we'll return mock data
    return {
      total: 120,
      pending: 8,
      completed: 112,
      recentOrders: [
        { id: 'ord-1', amount: 0.5, asset: 'XAU', status: 'completed', createdAt: new Date().toISOString() },
        { id: 'ord-2', amount: 1.2, asset: 'XAG', status: 'pending', createdAt: new Date().toISOString() },
        { id: 'ord-3', amount: 0.3, asset: 'XAU', status: 'completed', createdAt: new Date().toISOString() },
        { id: 'ord-4', amount: 2.0, asset: 'XAU', status: 'completed', createdAt: new Date().toISOString() },
        { id: 'ord-5', amount: 1.5, asset: 'XAG', status: 'pending', createdAt: new Date().toISOString() }
      ].slice(0, limit)
    };
  }
  
  /**
   * Get data for user stats widget
   * @param settings Widget settings
   * @returns User statistics
   */
  private async getUserStatsWidgetData(settings: any): Promise<any> {
    const period = settings?.period || 'today';
    
    // Mock data - would normally come from analytics service or database
    return {
      period,
      newUsers: 24,
      activeUsers: 156,
      conversionRate: 3.2,
      chart: settings?.showChart ? {
        labels: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
        data: [12, 18, 15, 22, 30, 25, 24]
      } : null
    };
  }
  
  /**
   * Get data for system health widget
   * @param settings Widget settings
   * @returns System health metrics
   */
  private async getSystemHealthWidgetData(settings: any): Promise<any> {
    const showDetails = settings?.showDetails ?? true;
    
    const data = {
      status: 'healthy',
      uptimeHours: 124,
      cpuLoad: 32,
      memoryUsage: 45,
      services: {
        api: 'healthy',
        web: 'healthy',
        db: 'healthy',
        cache: 'healthy'
      }
    };
    
    // Omit details if not requested
    if (!showDetails) {
      delete data.services;
    }
    
    return data;
  }
  
  /**
   * Get data for revenue chart widget
   * @param settings Widget settings
   * @returns Revenue data for charts
   */
  private async getRevenueChartWidgetData(settings: any): Promise<any> {
    const period = settings?.period || 'week';
    const chartType = settings?.chartType || 'line';
    
    // Generate labels based on period
    let labels: string[] = [];
    
    switch (period) {
      case 'day':
        labels = Array.from({ length: 24 }, (_, i) => `${i}:00`);
        break;
      case 'week':
        labels = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
        break;
      case 'month':
        labels = Array.from({ length: 30 }, (_, i) => `Day ${i + 1}`);
        break;
      case 'quarter':
        labels = Array.from({ length: 12 }, (_, i) => `Week ${i + 1}`);
        break;
      case 'year':
        labels = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
        break;
    }
    
    // Generate random data
    const data = labels.map(() => Math.floor(Math.random() * 1000) + 500);
    
    return {
      chartType,
      period,
      labels,
      data,
      total: data.reduce((sum, value) => sum + value, 0),
      currency: 'USD'
    };
  }
  
  /**
   * Get data for KYC status widget
   * @param settings Widget settings
   * @returns KYC verification statistics
   */
  private async getKycStatusWidgetData(settings: any): Promise<any> {
    const showPending = settings?.showPending ?? true;
    const showRejected = settings?.showRejected ?? true;
    const limit = settings?.limit || 5;
    
    // Mock data
    const result: any = {
      total: 200,
      verified: 145,
      pending: 45,
      rejected: 10,
    };
    
    if (showPending) {
      result.pendingItems = [
        { id: 'kyc-1', userId: 'user-1', documentType: 'PASSPORT', createdAt: new Date().toISOString() },
        { id: 'kyc-2', userId: 'user-2', documentType: 'ID_CARD', createdAt: new Date().toISOString() },
        { id: 'kyc-3', userId: 'user-3', documentType: 'DRIVER_LICENSE', createdAt: new Date().toISOString() }
      ].slice(0, limit);
    }
    
    if (showRejected) {
      result.rejectedItems = [
        { id: 'kyc-4', userId: 'user-4', documentType: 'PASSPORT', reason: 'Document expired', createdAt: new Date().toISOString() },
        { id: 'kyc-5', userId: 'user-5', documentType: 'ID_CARD', reason: 'Poor image quality', createdAt: new Date().toISOString() }
      ].slice(0, limit);
    }
    
    return result;
  }
}
