/**
 * SMS utility functions for sending messages
 */

import twilio from 'twilio';

// Initialize Twilio client
const accountSid = process.env.TWILIO_ACCOUNT_SID;
const authToken = process.env.TWILIO_AUTH_TOKEN;
const fromNumber = process.env.TWILIO_FROM_NUMBER;

/**
 * Send an SMS message using Twilio
 * @param to - Recipient phone number (must include country code, e.g., +123456789)
 * @param message - Message text to send
 * @returns Promise that resolves to the message SID on success
 */
export async function sendSMS(to: string, message: string): Promise<string> {
  // Validate environment variables
  if (!accountSid || !authToken || !fromNumber) {
    throw new Error('Twilio credentials are not properly configured');
  }
  
  try {
    // Create Twilio client
    const client = twilio(accountSid, authToken);
    
    // Send message
    const result = await client.messages.create({
      body: message,
      from: fromNumber,
      to: to
    });
    
    return result.sid;
  } catch (error) {
    console.error('Error sending SMS:', error);
    throw new Error('Failed to send SMS message');
  }
}

/**
 * Send a verification code via SMS
 * @param to - Recipient phone number
 * @param code - Verification code to send
 * @returns Promise that resolves to the message SID on success
 */
export async function sendVerificationSMS(to: string, code: string): Promise<string> {
  return sendSMS(to, `Your MelliGold verification code is: ${code}. It expires in 10 minutes.`);
}

/**
 * Mock SMS for development environments
 * @param to - Recipient phone number
 * @param message - Message text to send
 * @returns Promise that resolves to a mock message SID
 */
export async function mockSendSMS(to: string, message: string): Promise<string> {
  console.log(`[MOCK SMS] To: ${to} | Message: ${message}`);
  return `mock_${Date.now()}`;
}

// Use mock service in development if environment variable is set
const shouldUseMock = process.env.USE_MOCK_SMS === 'true' || process.env.NODE_ENV === 'development';

// Export the appropriate sending function based on environment
export default shouldUseMock ? mockSendSMS : sendSMS; 