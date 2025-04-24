import { z } from 'zod';

// Common schemas
export const paginationSchema = z.object({
  page: z.coerce.number().int().positive().optional().default(1),
  size: z.coerce.number().int().positive().max(100).optional().default(10),
});

export const dateRangeSchema = z.object({
  start_date: z.string().datetime().optional(),
  end_date: z.string().datetime().optional(),
});

// User schemas
export const userPreferencesSchema = z.object({
  language: z.enum(['en', 'fa']).optional(),
  theme: z.enum(['light', 'dark']).optional(),
  currency: z.enum(['irt', 'usd']).optional(),
  gold_unit: z.enum(['gram', 'mithqal', 'ounce']).optional(),
  notifications: z.object({
    email: z.boolean().optional(),
    push: z.boolean().optional(),
    sms: z.boolean().optional(),
  }).optional(),
});

export const updateUserSchema = z.object({
  full_name: z.string().min(3).max(100).optional(),
  short_name: z.string().min(2).max(50).optional(),
  phone_number: z.string().regex(/^\+?[0-9]{10,15}$/).optional(),
  address: z.string().max(255).optional(),
});

// Wallet schemas
export const depositSchema = z.object({
  amount: z.number().positive(),
  currency: z.enum(['IRT', 'XAU']),
  payment_method: z.enum(['bank_transfer', 'card']),
  description: z.string().max(255).optional(),
  reference_id: z.string().optional(),
});

export const withdrawSchema = z.object({
  amount: z.number().positive(),
  currency: z.enum(['IRT', 'XAU']),
  bank_card_id: z.string().uuid(),
  description: z.string().max(255).optional(),
});

export const transactionFilterSchema = z.object({
  ...paginationSchema.shape,
  transaction_type: z.enum(['deposit', 'withdrawal', 'buy', 'sell', 'transfer']).optional(),
  currency: z.enum(['IRT', 'XAU']).optional(),
  status: z.enum(['pending', 'processing', 'completed', 'failed', 'cancelled']).optional(),
  ...dateRangeSchema.shape,
});

// Order schemas
export const createOrderSchema = z.object({
  order_type: z.enum(['buy', 'sell']),
  asset: z.enum(['XAU']),
  quantity: z.number().positive().refine(val => {
    // Ensure quantity has at most 6 decimal places
    return val.toString().split('.')[1]?.length <= 6;
  }, { message: 'Quantity can have at most 6 decimal places' }),
  price: z.number().positive(),
  payment_method_id: z.string().uuid(),
});

export const createAutomatedOrderSchema = z.object({
  asset: z.enum(['XAU']),
  frequency: z.enum(['daily', 'weekly', 'monthly']),
  amount: z.number().positive(),
  start_date: z.string().datetime(),
  end_date: z.string().datetime().optional(),
});

export const orderFilterSchema = z.object({
  ...paginationSchema.shape,
  order_type: z.enum(['buy', 'sell']).optional(),
  status: z.enum(['pending', 'processing', 'completed', 'failed', 'cancelled']).optional(),
  asset: z.enum(['XAU']).optional(),
  ...dateRangeSchema.shape,
});

// Payment method schemas
export const addPaymentMethodSchema = z.object({
  method_type: z.enum(['card', 'bank_account']),
  name: z.string().min(3).max(100),
  card_number: z.string().regex(/^[0-9]{16}$/).optional(),
  card_holder: z.string().min(3).max(100).optional(),
  expiry_date: z.string().regex(/^(0[1-9]|1[0-2])\/[0-9]{2}$/).optional(),
  bank_name: z.string().optional(),
  account_number: z.string().optional(),
  iban: z.string().optional(),
});

// Notification schemas
export const notificationFilterSchema = z.object({
  ...paginationSchema.shape,
  read: z.boolean().optional(),
  type: z.enum(['system', 'order', 'transaction', 'security']).optional(),
});

// Auth schemas
export const registerSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8).max(100),
  full_name: z.string().min(3).max(100),
});

export const loginSchema = z.object({
  email: z.string().email(),
  password: z.string(),
});

export const resetPasswordSchema = z.object({
  email: z.string().email(),
});

export const changePasswordSchema = z.object({
  old_password: z.string(),
  new_password: z.string().min(8).max(100),
});

// Support ticket schemas
export const createTicketSchema = z.object({
  subject: z.string().min(3).max(255),
  message: z.string().min(10).max(2000),
  priority: z.enum(['low', 'medium', 'high']).optional().default('medium'),
  category: z.enum(['account', 'deposit', 'withdrawal', 'trading', 'other']),
  attachments: z.array(z.object({
    file_name: z.string(),
    file_type: z.string(),
    file_content: z.string(), // base64 encoded
  })).optional(),
});

export const ticketReplySchema = z.object({
  message: z.string().min(1).max(2000),
  attachments: z.array(z.object({
    file_name: z.string(),
    file_type: z.string(),
    file_content: z.string(), // base64 encoded
  })).optional(),
});

export const ticketFilterSchema = z.object({
  ...paginationSchema.shape,
  status: z.enum(['open', 'in_progress', 'closed']).optional(),
  priority: z.enum(['low', 'medium', 'high']).optional(),
  category: z.enum(['account', 'deposit', 'withdrawal', 'trading', 'other']).optional(),
});

// Feedback schema
export const feedbackSchema = z.object({
  rating: z.number().int().min(1).max(5),
  feedback: z.string().min(10).max(1000).optional(),
  category: z.enum(['general', 'platform', 'support', 'trading', 'security']),
});

// KYC schemas
export const kycSubmissionSchema = z.object({
  document_type: z.enum(['national_id', 'passport', 'driving_license']),
  front_image: z.string(), // base64 encoded
  back_image: z.string(), // base64 encoded
  selfie_image: z.string(), // base64 encoded
  address_proof: z.string().optional(), // base64 encoded
});

// Export all schemas
export const schemas = {
  pagination: paginationSchema,
  dateRange: dateRangeSchema,
  userPreferences: userPreferencesSchema,
  updateUser: updateUserSchema,
  deposit: depositSchema,
  withdraw: withdrawSchema,
  transactionFilter: transactionFilterSchema,
  createOrder: createOrderSchema,
  createAutomatedOrder: createAutomatedOrderSchema,
  orderFilter: orderFilterSchema,
  addPaymentMethod: addPaymentMethodSchema,
  notificationFilter: notificationFilterSchema,
  register: registerSchema,
  login: loginSchema,
  resetPassword: resetPasswordSchema,
  changePassword: changePasswordSchema,
  createTicket: createTicketSchema,
  ticketReply: ticketReplySchema,
  ticketFilter: ticketFilterSchema,
  feedback: feedbackSchema,
  kycSubmission: kycSubmissionSchema,
}; 