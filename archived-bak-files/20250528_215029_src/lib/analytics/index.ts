/**
 * Analytics Service
 * 
 * This module provides tracking and analytics functionality, integrating with various analytics providers.
 * It's used for tracking user behaviors, A/B test metrics, and other important events in the application.
 */

import { getCookie } from 'cookies-next';

// Analytics providers
export enum AnalyticsProvider {
  SEGMENT = 'segment',
  AMPLITUDE = 'amplitude',
  MIXPANEL = 'mixpanel',
  GOOGLE_ANALYTICS = 'google_analytics',
  CUSTOM = 'custom'
}

// Event types
export enum EventType {
  PAGE_VIEW = 'page_view',
  CLICK = 'click',
  FORM_SUBMIT = 'form_submit',
  CONVERSION = 'conversion',
  EXPERIMENT_VIEW = 'experiment_view',
  EXPERIMENT_METRIC = 'experiment_metric',
  FEATURE_USAGE = 'feature_usage',
  USER_PROFILE = 'user_profile',
  ERROR = 'error',
  PERFORMANCE = 'performance',
  CUSTOM = 'custom'
}

// Analytics provider configuration
export interface AnalyticsConfig {
  providers: {
    [key in AnalyticsProvider]?: {
      enabled: boolean;
      apiKey?: string;
      options?: Record<string, any>;
    }
  };
  debug?: boolean;
  sampling?: number; // 0-100, percentage of events to track
  userIdCookie?: string;
}

// Default configuration
const DEFAULT_CONFIG: AnalyticsConfig = {
  providers: {
    [AnalyticsProvider.SEGMENT]: {
      enabled: process.env.NODE_ENV === 'production',
      apiKey: process.env.NEXT_PUBLIC_SEGMENT_API_KEY
    },
    [AnalyticsProvider.AMPLITUDE]: {
      enabled: false
    },
    [AnalyticsProvider.MIXPANEL]: {
      enabled: false
    },
    [AnalyticsProvider.GOOGLE_ANALYTICS]: {
      enabled: process.env.NODE_ENV === 'production',
      apiKey: process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID
    },
    [AnalyticsProvider.CUSTOM]: {
      enabled: true
    }
  },
  debug: process.env.NODE_ENV !== 'production',
  sampling: 100,
  userIdCookie: 'mg_user_id'
};

// Analytics instance with configuration
export class Analytics {
  private config: AnalyticsConfig;
  private initialized: boolean = false;
  private eventQueue: Array<{name: string, data: Record<string, any>}> = [];
  private customEndpoint?: string;
  
  constructor(config: Partial<AnalyticsConfig> = {}) {
    this.config = {
      ...DEFAULT_CONFIG,
      ...config,
      providers: {
        ...DEFAULT_CONFIG.providers,
        ...(config.providers || {})
      }
    };
  }
  
  /**
   * Initialize analytics providers
   */
  public init(): void {
    if (this.initialized) return;
    
    // Initialize each enabled provider
    Object.entries(this.config.providers).forEach(([provider, config]) => {
      if (config?.enabled) {
        this.initProvider(provider as AnalyticsProvider, config);
      }
    });
    
    this.initialized = true;
    
    // Process any queued events
    this.processQueue();
  }
  
  /**
   * Initialize a specific analytics provider
   */
  private initProvider(provider: AnalyticsProvider, config: any): void {
    try {
      switch (provider) {
        case AnalyticsProvider.SEGMENT:
          this.initSegment(config.apiKey);
          break;
        case AnalyticsProvider.AMPLITUDE:
          this.initAmplitude(config.apiKey, config.options);
          break;
        case AnalyticsProvider.MIXPANEL:
          this.initMixpanel(config.apiKey, config.options);
          break;
        case AnalyticsProvider.GOOGLE_ANALYTICS:
          this.initGoogleAnalytics(config.apiKey);
          break;
        case AnalyticsProvider.CUSTOM:
          this.customEndpoint = config.options?.endpoint;
          break;
      }
    } catch (error) {
      console.error(`Failed to initialize analytics provider: ${provider}`, error);
    }
  }
  
  /**
   * Initialize Segment analytics
   */
  private initSegment(apiKey?: string): void {
    if (!apiKey) return;
    
    // Add Segment snippet (simplified for example)
    if (typeof window !== 'undefined' && !window.analytics) {
      console.log('Initializing Segment with API key:', apiKey);
      // In a real implementation, this would load the actual Segment script
    }
  }
  
  /**
   * Initialize Amplitude analytics
   */
  private initAmplitude(apiKey?: string, options?: any): void {
    if (!apiKey) return;
    
    // Add Amplitude snippet (simplified for example)
    if (typeof window !== 'undefined' && !window.amplitude) {
      console.log('Initializing Amplitude with API key:', apiKey);
      // In a real implementation, this would load the actual Amplitude script
    }
  }
  
  /**
   * Initialize Mixpanel analytics
   */
  private initMixpanel(apiKey?: string, options?: any): void {
    if (!apiKey) return;
    
    // Add Mixpanel snippet (simplified for example)
    if (typeof window !== 'undefined' && !window.mixpanel) {
      console.log('Initializing Mixpanel with API key:', apiKey);
      // In a real implementation, this would load the actual Mixpanel script
    }
  }
  
  /**
   * Initialize Google Analytics
   */
  private initGoogleAnalytics(measurementId?: string): void {
    if (!measurementId) return;
    
    // Add GA4 snippet (simplified for example)
    if (typeof window !== 'undefined' && !window.gtag) {
      console.log('Initializing Google Analytics with Measurement ID:', measurementId);
      // In a real implementation, this would load the actual GA script
    }
  }
  
  /**
   * Process queued events after initialization
   */
  private processQueue(): void {
    this.eventQueue.forEach(event => {
      this.trackEventToProviders(event.name, event.data);
    });
    this.eventQueue = [];
  }
  
  /**
   * Track an event to all enabled providers
   */
  public trackEvent(name: string, data: Record<string, any> = {}): void {
    // Apply sampling
    if (this.config.sampling && this.config.sampling < 100) {
      const random = Math.random() * 100;
      if (random > this.config.sampling) {
        return;
      }
    }
    
    // If not initialized yet, queue the event
    if (!this.initialized) {
      this.eventQueue.push({ name, data });
      return;
    }
    
    this.trackEventToProviders(name, data);
  }
  
  /**
   * Send event to all enabled providers
   */
  private trackEventToProviders(name: string, data: Record<string, any>): void {
    // Add common properties
    const eventData = {
      ...data,
      timestamp: new Date().toISOString(),
      url: typeof window !== 'undefined' ? window.location.href : '',
      userId: this.getUserId()
    };
    
    // Log if debug mode is enabled
    if (this.config.debug) {
      console.log(`Analytics Event: ${name}`, eventData);
    }
    
    // Track to each enabled provider
    Object.entries(this.config.providers).forEach(([provider, config]) => {
      if (config?.enabled) {
        this.trackToProvider(provider as AnalyticsProvider, name, eventData);
      }
    });
  }
  
  /**
   * Track event to a specific provider
   */
  private trackToProvider(provider: AnalyticsProvider, name: string, data: Record<string, any>): void {
    try {
      switch (provider) {
        case AnalyticsProvider.SEGMENT:
          this.trackToSegment(name, data);
          break;
        case AnalyticsProvider.AMPLITUDE:
          this.trackToAmplitude(name, data);
          break;
        case AnalyticsProvider.MIXPANEL:
          this.trackToMixpanel(name, data);
          break;
        case AnalyticsProvider.GOOGLE_ANALYTICS:
          this.trackToGoogleAnalytics(name, data);
          break;
        case AnalyticsProvider.CUSTOM:
          this.trackToCustomEndpoint(name, data);
          break;
      }
    } catch (error) {
      console.error(`Failed to track event to provider: ${provider}`, error);
    }
  }
  
  /**
   * Track event to Segment
   */
  private trackToSegment(name: string, data: Record<string, any>): void {
    if (typeof window !== 'undefined' && window.analytics) {
      window.analytics.track(name, data);
    }
  }
  
  /**
   * Track event to Amplitude
   */
  private trackToAmplitude(name: string, data: Record<string, any>): void {
    if (typeof window !== 'undefined' && window.amplitude) {
      window.amplitude.getInstance().logEvent(name, data);
    }
  }
  
  /**
   * Track event to Mixpanel
   */
  private trackToMixpanel(name: string, data: Record<string, any>): void {
    if (typeof window !== 'undefined' && window.mixpanel) {
      window.mixpanel.track(name, data);
    }
  }
  
  /**
   * Track event to Google Analytics
   */
  private trackToGoogleAnalytics(name: string, data: Record<string, any>): void {
    if (typeof window !== 'undefined' && window.gtag) {
      window.gtag('event', name, data);
    }
  }
  
  /**
   * Track event to custom endpoint
   */
  private trackToCustomEndpoint(name: string, data: Record<string, any>): void {
    if (!this.customEndpoint) return;
    
    // Send to custom API endpoint
    fetch(this.customEndpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        event: name,
        data
      }),
      credentials: 'include'
    }).catch(error => {
      console.error('Failed to send analytics to custom endpoint:', error);
    });
  }
  
  /**
   * Get the user ID from the cookie
   */
  private getUserId(): string | null {
    if (typeof window === 'undefined') return null;
    
    return getCookie(this.config.userIdCookie || 'mg_user_id') as string || null;
  }
  
  /**
   * Identify a user
   */
  public identify(userId: string, traits: Record<string, any> = {}): void {
    if (!this.initialized) {
      this.init();
    }
    
    Object.entries(this.config.providers).forEach(([provider, config]) => {
      if (config?.enabled) {
        this.identifyWithProvider(provider as AnalyticsProvider, userId, traits);
      }
    });
  }
  
  /**
   * Identify user with a specific provider
   */
  private identifyWithProvider(provider: AnalyticsProvider, userId: string, traits: Record<string, any>): void {
    try {
      switch (provider) {
        case AnalyticsProvider.SEGMENT:
          if (typeof window !== 'undefined' && window.analytics) {
            window.analytics.identify(userId, traits);
          }
          break;
        case AnalyticsProvider.AMPLITUDE:
          if (typeof window !== 'undefined' && window.amplitude) {
            window.amplitude.getInstance().setUserId(userId);
            window.amplitude.getInstance().setUserProperties(traits);
          }
          break;
        case AnalyticsProvider.MIXPANEL:
          if (typeof window !== 'undefined' && window.mixpanel) {
            window.mixpanel.identify(userId);
            window.mixpanel.people.set(traits);
          }
          break;
        case AnalyticsProvider.CUSTOM:
          if (this.customEndpoint) {
            fetch(`${this.customEndpoint}/identify`, {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json'
              },
              body: JSON.stringify({
                userId,
                traits
              }),
              credentials: 'include'
            }).catch(error => {
              console.error('Failed to identify user with custom endpoint:', error);
            });
          }
          break;
      }
    } catch (error) {
      console.error(`Failed to identify user with provider: ${provider}`, error);
    }
  }
  
  /**
   * Track page view
   */
  public trackPageView(pageName?: string, properties: Record<string, any> = {}): void {
    if (typeof window === 'undefined') return;
    
    const url = window.location.href;
    const path = window.location.pathname;
    const title = pageName || document.title;
    
    this.trackEvent(EventType.PAGE_VIEW, {
      url,
      path,
      title,
      referrer: document.referrer,
      ...properties
    });
  }
}

// Extend global Window interface to include analytics libraries
declare global {
  interface Window {
    analytics?: any;
    amplitude?: any;
    mixpanel?: any;
    gtag?: any;
  }
}

// Create and export a singleton instance
const analyticsInstance = new Analytics();

// Initialize analytics on client side
if (typeof window !== 'undefined') {
  analyticsInstance.init();
}

// Export singleton instance methods as standalone functions
export const trackEvent = (name: string, data: Record<string, any> = {}) => 
  analyticsInstance.trackEvent(name, data);

export const identify = (userId: string, traits: Record<string, any> = {}) => 
  analyticsInstance.identify(userId, traits);

export const trackPageView = (pageName?: string, properties: Record<string, any> = {}) => 
  analyticsInstance.trackPageView(pageName, properties);

// Export the singleton instance as default
export default analyticsInstance; 