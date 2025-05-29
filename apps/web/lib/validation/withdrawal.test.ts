import { describe, it, expect } from 'vitest';
import { isHighRiskAmount, calculateWithdrawalFee, HIGH_RISK_THRESHOLD } from './withdrawal';

describe('isHighRiskAmount', () => {
  it('identifies high-risk amounts correctly', () => {
    // Just below threshold - should be false
    expect(isHighRiskAmount(HIGH_RISK_THRESHOLD - 1)).toBe(false);
    
    // At threshold - should be true
    expect(isHighRiskAmount(HIGH_RISK_THRESHOLD)).toBe(true);
    
    // Above threshold - should be true
    expect(isHighRiskAmount(HIGH_RISK_THRESHOLD + 1000)).toBe(true);
    expect(isHighRiskAmount(5000000)).toBe(true);
  });

  it('handles edge cases', () => {
    // Zero amount - should be false
    expect(isHighRiskAmount(0)).toBe(false);
    
    // Negative amount - should be false
    expect(isHighRiskAmount(-1000)).toBe(false);
    
    // Very large amount - should be true
    expect(isHighRiskAmount(Number.MAX_SAFE_INTEGER)).toBe(true);
  });

  it('handles invalid inputs', () => {
    // @ts-ignore - Testing with invalid input
    expect(isHighRiskAmount('1000000')).toBe(false);
    
    // @ts-ignore - Testing with invalid input
    expect(isHighRiskAmount(null)).toBe(false);
    
    // @ts-ignore - Testing with invalid input
    expect(isHighRiskAmount(undefined)).toBe(false);
    
    expect(isHighRiskAmount(NaN)).toBe(false);
  });
});

describe('calculateWithdrawalFee', () => {
  // Constants for fee calculation (from the implementation)
  const FEE_PERCENT = 0.1; // 0.1%
  const MIN_FEE = 10000; // 10,000 IRT
  const MAX_FEE = 50000; // 50,000 IRT
  
  it('calculates percentage fees correctly', () => {
    // Calculate a fee that should be between min and max
    const amount = 20000000; // 20,000,000 IRT
    const expectedFee = amount * (FEE_PERCENT / 100); // 20,000 IRT
    
    expect(calculateWithdrawalFee(amount)).toBe(expectedFee);
  });
  
  it('applies minimum fee for small amounts', () => {
    // Small amount that would result in fee below minimum
    const smallAmount = 1000000; // 1,000,000 IRT
    // This would result in 1,000 IRT fee which is below minimum
    
    expect(calculateWithdrawalFee(smallAmount)).toBe(MIN_FEE);
  });
  
  it('applies maximum fee for large amounts', () => {
    // Large amount that would result in fee above maximum
    const largeAmount = 100000000; // 100,000,000 IRT
    // This would result in 100,000 IRT fee which is above maximum
    
    expect(calculateWithdrawalFee(largeAmount)).toBe(MAX_FEE);
  });
  
  it('handles edge cases', () => {
    // Zero amount
    expect(calculateWithdrawalFee(0)).toBe(0);
    
    // Negative amount
    expect(calculateWithdrawalFee(-1000)).toBe(0);
    
    // Very large amount
    expect(calculateWithdrawalFee(Number.MAX_SAFE_INTEGER)).toBe(MAX_FEE);
  });
  
  it('handles invalid inputs', () => {
    // @ts-ignore - Testing with invalid input
    expect(calculateWithdrawalFee('1000000')).toBe(0);
    
    // @ts-ignore - Testing with invalid input
    expect(calculateWithdrawalFee(null)).toBe(0);
    
    // @ts-ignore - Testing with invalid input
    expect(calculateWithdrawalFee(undefined)).toBe(0);
    
    expect(calculateWithdrawalFee(NaN)).toBe(0);
  });
}); 