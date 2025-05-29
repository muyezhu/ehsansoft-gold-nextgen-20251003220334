import { describe, it, expect } from 'vitest';
import { z } from 'zod';

// Recreate the withdrawalSchema from WithdrawalForm.tsx
const withdrawalSchema = z.object({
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

// Define a helper function to validate and return errors
function validateWithdrawal(data: any) {
  try {
    withdrawalSchema.parse(data);
    return { success: true, errors: null };
  } catch (error) {
    if (error instanceof z.ZodError) {
      const formattedErrors = error.errors.reduce((acc: Record<string, string>, curr) => {
        const path = curr.path[0] as string;
        acc[path] = curr.message;
        return acc;
      }, {});
      return { success: false, errors: formattedErrors };
    }
    return { success: false, errors: { form: 'Unknown validation error' } };
  }
}

describe('Withdrawal Form Validation', () => {
  it('validates a correct withdrawal form', () => {
    const validData = {
      amount: '1000.00',
      accountNumber: '1234567890123456',
      accountName: 'John Doe',
      description: 'Monthly withdrawal'
    };
    
    const result = validateWithdrawal(validData);
    expect(result.success).toBe(true);
    expect(result.errors).toBeNull();
  });
  
  it('rejects invalid amount values', () => {
    // Empty amount
    let result = validateWithdrawal({
      amount: '',
      accountNumber: '1234567890123456',
      accountName: 'John Doe'
    });
    expect(result.success).toBe(false);
    expect(result.errors).toHaveProperty('amount');
    
    // Non-numeric amount
    result = validateWithdrawal({
      amount: 'abc',
      accountNumber: '1234567890123456',
      accountName: 'John Doe'
    });
    expect(result.success).toBe(false);
    expect(result.errors).toHaveProperty('amount');
    
    // Zero amount
    result = validateWithdrawal({
      amount: '0',
      accountNumber: '1234567890123456',
      accountName: 'John Doe'
    });
    expect(result.success).toBe(false);
    expect(result.errors).toHaveProperty('amount');
    
    // Negative amount
    result = validateWithdrawal({
      amount: '-100',
      accountNumber: '1234567890123456',
      accountName: 'John Doe'
    });
    expect(result.success).toBe(false);
    expect(result.errors).toHaveProperty('amount');
  });
  
  it('rejects invalid account numbers', () => {
    // Too short
    let result = validateWithdrawal({
      amount: '1000',
      accountNumber: '12345',
      accountName: 'John Doe'
    });
    expect(result.success).toBe(false);
    expect(result.errors).toHaveProperty('accountNumber');
    
    // Too long
    result = validateWithdrawal({
      amount: '1000',
      accountNumber: '12345678901234567890123456789',
      accountName: 'John Doe'
    });
    expect(result.success).toBe(false);
    expect(result.errors).toHaveProperty('accountNumber');
    
    // Non-digit characters
    result = validateWithdrawal({
      amount: '1000',
      accountNumber: '123456789012345X',
      accountName: 'John Doe'
    });
    expect(result.success).toBe(false);
    expect(result.errors).toHaveProperty('accountNumber');
  });
  
  it('rejects invalid account names', () => {
    // Too short
    let result = validateWithdrawal({
      amount: '1000',
      accountNumber: '1234567890123456',
      accountName: 'Jo'
    });
    expect(result.success).toBe(false);
    expect(result.errors).toHaveProperty('accountName');
    
    // Too long
    const veryLongName = 'A'.repeat(101);
    result = validateWithdrawal({
      amount: '1000',
      accountNumber: '1234567890123456',
      accountName: veryLongName
    });
    expect(result.success).toBe(false);
    expect(result.errors).toHaveProperty('accountName');
  });
  
  it('handles multiple validation errors', () => {
    const result = validateWithdrawal({
      amount: '-50',
      accountNumber: '123',
      accountName: 'J'
    });
    
    expect(result.success).toBe(false);
    expect(result.errors).toHaveProperty('amount');
    expect(result.errors).toHaveProperty('accountNumber');
    expect(result.errors).toHaveProperty('accountName');
  });
}); 