/**
 * Withdrawal validation utilities
 */

import { z } from 'zod';

/**
 * High-risk threshold for withdrawals (in IRT)
 * Withdrawals above this amount require additional verification
 */
export const HIGH_RISK_THRESHOLD = 2000000; // 2,000,000 IRT

/**
 * Check if a withdrawal amount is considered high-risk
 * High-risk withdrawals require additional verification steps
 * 
 * @param amount The withdrawal amount to check
 * @returns Boolean indicating if the amount is high-risk
 */
export function isHighRiskAmount(amount: number): boolean {
  // Ensure amount is a number
  if (typeof amount !== 'number' || isNaN(amount)) {
    return false;
  }
  
  // Check if amount exceeds the threshold
  return amount >= HIGH_RISK_THRESHOLD;
}

/**
 * Calculate withdrawal fee based on amount
 * 
 * @param amount The withdrawal amount
 * @returns The calculated fee
 */
export function calculateWithdrawalFee(amount: number): number {
  // Constants for fee calculation
  const FEE_PERCENT = 0.1; // 0.1%
  const MIN_FEE = 10000; // 10,000 IRT
  const MAX_FEE = 50000; // 50,000 IRT
  
  // Ensure amount is a number
  if (typeof amount !== 'number' || isNaN(amount) || amount <= 0) {
    return 0;
  }
  
  // Calculate fee as percentage
  const percentFee = amount * (FEE_PERCENT / 100);
  
  // Apply min/max constraints
  if (percentFee < MIN_FEE) {
    return MIN_FEE;
  } else if (percentFee > MAX_FEE) {
    return MAX_FEE;
  }
  
  return percentFee;
}

/**
 * Zod schema for validating withdrawal requests
 */
export const withdrawalSchema = z.object({
  amount: z
    .string()
    .min(1, "Amount is required")
    .refine((val) => !isNaN(parseFloat(val)), {
      message: "Amount must be a valid number",
    })
    .refine((val) => parseFloat(val) > 0, {
      message: "Amount must be greater than zero",
    }),
  accountNumber: z
    .string()
    .min(16, "Account number must be at least 16 digits")
    .max(26, "Account number must be at most 26 digits")
    .regex(/^\d+$/, "Account number can only contain digits"),
  accountName: z
    .string()
    .min(3, "Account name must be at least 3 characters")
    .max(100, "Account name must be at most 100 characters"),
  description: z.string().optional(),
});

/**
 * Type for withdrawal form data based on schema
 */
export type WithdrawalFormValues = z.infer<typeof withdrawalSchema>; 