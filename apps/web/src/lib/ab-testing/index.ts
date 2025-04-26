/**
 * A/B Testing Framework for UI Optimizations
 * 
 * This module provides a comprehensive framework for running A/B tests on UI components
 * and tracking their performance metrics for optimization decisions.
 */

import { useEffect, useState } from 'react';
import { useRouter } from 'next/router';
import { v4 as uuidv4 } from 'uuid';
import { getCookie, setCookie } from 'cookies-next';
import { trackEvent } from '../analytics';

/**
 * Types of metrics that can be tracked for experiments
 */
export enum MetricType {
  CLICK = 'click',
  VIEW = 'view',
  CONVERSION = 'conversion',
  TIME_ON_PAGE = 'time_on_page',
  ENGAGEMENT = 'engagement',
  NAVIGATION = 'navigation',
  COMPLETION = 'completion',
  CUSTOM = 'custom'
}

/**
 * Experiment status
 */
export enum ExperimentStatus {
  ACTIVE = 'active',
  PAUSED = 'paused',
  COMPLETED = 'completed',
  DRAFT = 'draft'
}

/**
 * Interface for experiment configuration
 */
export interface ExperimentConfig {
  id: string;
  name: string;
  description?: string;
  status: ExperimentStatus;
  variants: Variant[];
  userTargeting?: UserTargeting;
  metrics: ExperimentMetric[];
  startDate: Date;
  endDate?: Date;
  sampleSize?: number;
  winningCondition?: WinningCondition;
}

/**
 * Interface for experiment variants
 */
export interface Variant {
  id: string;
  name: string;
  weight: number; // Percentage of traffic to allocate (0-100)
  isControl?: boolean;
}

/**
 * Interface for user targeting options
 */
export interface UserTargeting {
  userType?: 'new' | 'returning' | 'all';
  countries?: string[];
  devices?: ('desktop' | 'mobile' | 'tablet')[];
  browserLanguages?: string[];
  userRoles?: string[];
}

/**
 * Interface for experiment metrics
 */
export interface ExperimentMetric {
  id: string;
  name: string;
  type: MetricType;
  selector?: string; // CSS selector for click/view metrics
  conversionUrl?: string; // URL pattern that indicates conversion
  eventName?: string; // Custom event name to track
  weight?: number; // Weight for this metric in determining winner (default: 1)
}

/**
 * Interface for experiment results
 */
export interface ExperimentResults {
  experimentId: string;
  variantId: string;
  metrics: Record<string, number>;
  userCount: number;
  conversionRate?: number;
  significanceLevel?: number;
}

/**
 * Interface for winning condition
 */
export interface WinningCondition {
  primaryMetricId: string;
  minimumImprovement: number; // Percentage improvement required (e.g., 5)
  confidenceLevel: number; // Statistical confidence required (e.g., 95)
  minimumSampleSize: number; // Minimum users per variant
}

/**
 * Active experiments in the system
 * (In a real implementation, this would be fetched from an API)
 */
export const EXPERIMENTS: ExperimentConfig[] = [
  {
    id: 'exp-001',
    name: 'Trade Button Color Test',
    description: 'Testing different colors for the trade button to optimize conversion',
    status: ExperimentStatus.ACTIVE,
    variants: [
      { id: 'control', name: 'Default Green', weight: 50, isControl: true },
      { id: 'variant-a', name: 'Gold', weight: 25 },
      { id: 'variant-b', name: 'Blue', weight: 25 }
    ],
    userTargeting: {
      userType: 'all',
    },
    metrics: [
      { 
        id: 'button-click', 
        name: 'Button Click', 
        type: MetricType.CLICK, 
        selector: '.trade-button', 
        weight: 1 
      },
      { 
        id: 'trade-completion', 
        name: 'Trade Completion', 
        type: MetricType.CONVERSION, 
        conversionUrl: '/trading/confirmation',
        weight: 3
      }
    ],
    startDate: new Date('2025-04-01'),
    endDate: new Date('2025-05-01'),
    sampleSize: 3000,
    winningCondition: {
      primaryMetricId: 'trade-completion',
      minimumImprovement: 5,
      confidenceLevel: 95,
      minimumSampleSize: 500
    }
  },
  {
    id: 'exp-002',
    name: 'Checkout Flow Test',
    description: 'Testing simplified vs detailed checkout flow',
    status: ExperimentStatus.ACTIVE,
    variants: [
      { id: 'control', name: 'Current Flow', weight: 50, isControl: true },
      { id: 'variant-a', name: 'Simplified Flow', weight: 50 }
    ],
    metrics: [
      { 
        id: 'checkout-start', 
        name: 'Checkout Started', 
        type: MetricType.NAVIGATION, 
        weight: 1 
      },
      { 
        id: 'checkout-completion', 
        name: 'Checkout Completed', 
        type: MetricType.CONVERSION, 
        conversionUrl: '/checkout/success',
        weight: 5
      },
      { 
        id: 'time-to-complete', 
        name: 'Time to Complete', 
        type: MetricType.TIME_ON_PAGE, 
        weight: 2 
      }
    ],
    startDate: new Date('2025-04-10'),
  }
];

// User identification, stored in cookie
const USER_COOKIE_NAME = 'mg_user_id';
const VARIANT_COOKIE_PREFIX = 'mg_variant_';
const COOKIE_EXPIRY = 60 * 60 * 24 * 30; // 30 days

/**
 * Get or create the user ID for A/B testing
 */
export function getOrCreateUserId(): string {
  let userId = getCookie(USER_COOKIE_NAME) as string;
  
  if (!userId) {
    userId = uuidv4();
    setCookie(USER_COOKIE_NAME, userId, { maxAge: COOKIE_EXPIRY, path: '/' });
  }
  
  return userId;
}

/**
 * Check if user qualifies for an experiment based on targeting criteria
 */
export function qualifiesForExperiment(experiment: ExperimentConfig): boolean {
  // If no targeting specified, everyone qualifies
  if (!experiment.userTargeting) {
    return true;
  }
  
  const { userTargeting } = experiment;
  
  // Implement checks for each targeting option
  // For example (simplified):
  
  // User type check
  if (userTargeting.userType && userTargeting.userType !== 'all') {
    const isReturningUser = !!getCookie(USER_COOKIE_NAME);
    if (
      (userTargeting.userType === 'new' && isReturningUser) ||
      (userTargeting.userType === 'returning' && !isReturningUser)
    ) {
      return false;
    }
  }
  
  // Add more targeting checks here as needed
  // (country, device, language, roles, etc.)
  
  return true;
}

/**
 * Assign a user to a variant for an experiment
 */
export function assignUserToVariant(experimentId: string): string {
  const experiment = EXPERIMENTS.find(exp => exp.id === experimentId);
  if (!experiment || experiment.status !== ExperimentStatus.ACTIVE) {
    return 'control';
  }
  
  // Check if user already assigned to a variant
  const variantCookieName = `${VARIANT_COOKIE_PREFIX}${experimentId}`;
  const existingVariant = getCookie(variantCookieName) as string;
  if (existingVariant) {
    return existingVariant;
  }
  
  // Check if user qualifies for experiment
  if (!qualifiesForExperiment(experiment)) {
    return 'control';
  }
  
  // Randomly assign variant based on weights
  const variants = experiment.variants;
  const weightSum = variants.reduce((sum, variant) => sum + variant.weight, 0);
  const randomNum = Math.random() * weightSum;
  
  let cumulativeWeight = 0;
  for (const variant of variants) {
    cumulativeWeight += variant.weight;
    if (randomNum <= cumulativeWeight) {
      // Save assignment to cookie
      setCookie(variantCookieName, variant.id, { maxAge: COOKIE_EXPIRY, path: '/' });
      
      // Track experiment view
      trackEvent('experiment_view', {
        experimentId,
        variantId: variant.id,
        experimentName: experiment.name,
        variantName: variant.name,
        userId: getOrCreateUserId()
      });
      
      return variant.id;
    }
  }
  
  // Fallback to control
  return 'control';
}

/**
 * Track an experiment metric
 */
export function trackExperimentMetric(
  experimentId: string,
  metricId: string,
  value: number = 1,
  additionalData: Record<string, any> = {}
): void {
  const experiment = EXPERIMENTS.find(exp => exp.id === experimentId);
  if (!experiment) return;
  
  const metric = experiment.metrics.find(m => m.id === metricId);
  if (!metric) return;
  
  const variantCookieName = `${VARIANT_COOKIE_PREFIX}${experimentId}`;
  const variantId = getCookie(variantCookieName) as string;
  if (!variantId) return;
  
  trackEvent('experiment_metric', {
    experimentId,
    experimentName: experiment.name,
    metricId,
    metricName: metric.name,
    metricType: metric.type,
    variantId,
    value,
    userId: getOrCreateUserId(),
    timestamp: new Date().toISOString(),
    ...additionalData
  });
}

/**
 * React hook to use an experiment in components
 */
export function useExperiment(experimentId: string) {
  const [variantId, setVariantId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  
  useEffect(() => {
    // Assign user to variant
    const variant = assignUserToVariant(experimentId);
    setVariantId(variant);
    setIsLoading(false);
  }, [experimentId]);
  
  const trackMetric = (metricId: string, value: number = 1, additionalData: Record<string, any> = {}) => {
    trackExperimentMetric(experimentId, metricId, value, additionalData);
  };
  
  const experiment = EXPERIMENTS.find(exp => exp.id === experimentId);
  
  return {
    variantId,
    isLoading,
    trackMetric,
    isControl: variantId === 'control' || experiment?.variants.find(v => v.id === variantId)?.isControl,
    experiment
  };
}

/**
 * Experimental component wrapper
 */
export function ABTestWrapper({
  experimentId,
  control,
  variants,
  children,
}: {
  experimentId: string;
  control: React.ReactNode;
  variants: Record<string, React.ReactNode>;
  children?: React.ReactNode;
}) {
  const { variantId, isLoading } = useExperiment(experimentId);
  
  if (isLoading) {
    return control; // Default to control while loading
  }
  
  if (variantId && variants[variantId]) {
    return variants[variantId];
  }
  
  return control;
}

/**
 * Statistical functions for analyzing experiment results
 */

/**
 * Calculate the confidence interval for a conversion rate
 * (Using Wilson score interval)
 */
export function calculateConfidenceInterval(
  conversions: number,
  trials: number,
  confidenceLevel: number = 0.95
): { lower: number; upper: number } {
  const z = confidenceLevel === 0.95 ? 1.96 : confidenceLevel === 0.99 ? 2.576 : 1.645;
  const p = conversions / trials;
  
  const term1 = p + (z * z) / (2 * trials);
  const term2 = z * Math.sqrt((p * (1 - p) + (z * z) / (4 * trials)) / trials);
  const term3 = 1 + (z * z) / trials;
  
  const lower = Math.max(0, (term1 - term2) / term3);
  const upper = Math.min(1, (term1 + term2) / term3);
  
  return { lower, upper };
}

/**
 * Check if a variant is significantly better than the control
 */
export function isSignificantlyBetter(
  controlConversions: number,
  controlTrials: number,
  variantConversions: number,
  variantTrials: number,
  confidenceLevel: number = 0.95
): boolean {
  const controlCI = calculateConfidenceInterval(controlConversions, controlTrials, confidenceLevel);
  const variantCI = calculateConfidenceInterval(variantConversions, variantTrials, confidenceLevel);
  
  // If the lower bound of variant is higher than the upper bound of control,
  // we can be confident that the variant is better
  return variantCI.lower > controlCI.upper;
}

/**
 * Calculate the conversion rate improvement
 */
export function calculateImprovement(
  controlConversions: number,
  controlTrials: number,
  variantConversions: number,
  variantTrials: number
): number {
  const controlRate = controlConversions / controlTrials;
  const variantRate = variantConversions / variantTrials;
  
  return ((variantRate - controlRate) / controlRate) * 100;
}

/**
 * Get the recommended winning variant based on results
 */
export function getWinningVariant(
  results: Record<string, ExperimentResults>,
  winningCondition: WinningCondition
): string | null {
  const controlResults = Object.values(results).find(r => 
    r.variantId === 'control' || r.variantId.includes('control')
  );
  
  if (!controlResults) return null;
  
  let winner = null;
  let bestImprovement = 0;
  
  for (const [variantId, variantResults] of Object.entries(results)) {
    if (variantId === 'control' || variantId.includes('control')) continue;
    
    // Skip if sample size too small
    if (variantResults.userCount < winningCondition.minimumSampleSize) continue;
    
    const controlMetricValue = controlResults.metrics[winningCondition.primaryMetricId] || 0;
    const variantMetricValue = variantResults.metrics[winningCondition.primaryMetricId] || 0;
    
    const improvement = calculateImprovement(
      controlMetricValue,
      controlResults.userCount,
      variantMetricValue,
      variantResults.userCount
    );
    
    const isSignificant = isSignificantlyBetter(
      controlMetricValue,
      controlResults.userCount,
      variantMetricValue,
      variantResults.userCount,
      winningCondition.confidenceLevel / 100
    );
    
    if (
      improvement > winningCondition.minimumImprovement &&
      isSignificant &&
      improvement > bestImprovement
    ) {
      winner = variantId;
      bestImprovement = improvement;
    }
  }
  
  return winner;
}

/**
 * Example function to get experiment results
 * (In a real implementation, this would fetch data from an API)
 */
export function getExperimentResults(experimentId: string): Promise<Record<string, ExperimentResults>> {
  // Mock implementation for demo purposes
  return new Promise((resolve) => {
    setTimeout(() => {
      resolve({
        'control': {
          experimentId,
          variantId: 'control',
          metrics: {
            'button-click': 180,
            'trade-completion': 75
          },
          userCount: 500,
          conversionRate: 0.15,
          significanceLevel: 0.95
        },
        'variant-a': {
          experimentId,
          variantId: 'variant-a',
          metrics: {
            'button-click': 210,
            'trade-completion': 96
          },
          userCount: 500,
          conversionRate: 0.192,
          significanceLevel: 0.98
        },
        'variant-b': {
          experimentId,
          variantId: 'variant-b',
          metrics: {
            'button-click': 195,
            'trade-completion': 84
          },
          userCount: 500,
          conversionRate: 0.168,
          significanceLevel: 0.90
        }
      });
    }, 500);
  });
} 