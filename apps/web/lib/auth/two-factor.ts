import * as crypto from 'crypto';
import { encode as encodeBase32, decode as decodeBase32 } from 'hi-base32';
import * as OTPAuth from 'otpauth';
import { prisma } from '@/lib/prisma';
import { authenticator } from 'otplib';
import qrcode from 'qrcode';
import { sendSMS } from '@/lib/sms';
import twilio from 'twilio';
import { User } from '@prisma/client';

// Constants for TOTP configuration
const TOTP_ALGORITHM = 'SHA1';
const TOTP_DIGITS = 6;
const TOTP_PERIOD = 30; // seconds
const TOTP_ISSUER = 'MelliGold';

// Recovery codes settings
const RECOVERY_CODE_COUNT = 10;
const RECOVERY_CODE_LENGTH = 10;

const BASE32_CHARSET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';

/**
 * Encode a buffer to a base32 string
 */
export function encodeBase32(buffer: Buffer): string {
  let output = '';
  let bits = 0;
  let value = 0;
  
  for (let i = 0; i < buffer.length; i++) {
    value = (value << 8) | buffer[i];
    bits += 8;
    
    while (bits >= 5) {
      output += BASE32_CHARSET[(value >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }
  
  if (bits > 0) {
    output += BASE32_CHARSET[(value << (5 - bits)) & 31];
  }
  
  return output;
}

/**
 * Decode a base32 string to a buffer
 */
export function decodeBase32(input: string): Buffer {
  let bytes = [];
  let buffer = 0;
  let bitsLeft = 0;
  
  input = input.toUpperCase().replace(/[^A-Z2-7]/g, '');
  
  for (let i = 0; i < input.length; i++) {
    const value = BASE32_CHARSET.indexOf(input[i]);
    if (value === -1) continue;
    
    buffer = (buffer << 5) | value;
    bitsLeft += 5;
    
    if (bitsLeft >= 8) {
      bytes.push((buffer >>> (bitsLeft - 8)) & 255);
      bitsLeft -= 8;
    }
  }
  
  return Buffer.from(bytes);
}

/**
 * Generate a random TOTP secret
 */
export function generateTOTPSecret(): string {
  const buffer = crypto.randomBytes(20);
  const secret = encodeBase32(buffer);
  return secret.replace(/=/g, '');
}

/**
 * Calculate TOTP code for a given secret and time
 */
export function calculateTOTP(secret: string, timestamp = Date.now()): string {
  const totp = new OTPAuth.TOTP({
    issuer: TOTP_ISSUER,
    label: 'User',
    algorithm: TOTP_ALGORITHM,
    digits: TOTP_DIGITS,
    period: TOTP_PERIOD,
    secret: OTPAuth.Secret.fromBase32(secret),
  });
  
  return totp.generate();
}

/**
 * Verify a TOTP code against a secret
 */
export function verifyTOTP(secret: string, token: string): boolean {
  const totp = new OTPAuth.TOTP({
    issuer: TOTP_ISSUER,
    label: 'User',
    algorithm: TOTP_ALGORITHM,
    digits: TOTP_DIGITS,
    period: TOTP_PERIOD,
    secret: OTPAuth.Secret.fromBase32(secret),
  });
  
  const delta = totp.validate({ token });
  return delta !== null;
}

/**
 * Generate a TOTP URI for QR code generation
 */
export function generateTOTPUri(user: User, secret: string): string {
  const totp = new OTPAuth.TOTP({
    issuer: 'MelliGold',
    label: `MelliGold:${user.email}`,
    algorithm: 'SHA1',
    digits: 6,
    period: 30,
    secret: OTPAuth.Secret.fromHex(secret)
  });
  
  return totp.toString();
}

/**
 * Generate a set of recovery codes
 */
export function generateRecoveryCodes(): string[] {
  const codes = [];
  for (let i = 0; i < RECOVERY_CODE_COUNT; i++) {
    const buffer = crypto.randomBytes(Math.ceil(RECOVERY_CODE_LENGTH / 2));
    const code = buffer.toString('hex').slice(0, RECOVERY_CODE_LENGTH);
    codes.push(code);
  }
  return codes;
}

/**
 * Hash a recovery code for secure storage
 */
export function hashRecoveryCode(code: string): string {
  return crypto.createHash('sha256').update(code).digest('hex');
}

/**
 * Generate a random SMS code
 */
export function generateSMSCode(): string {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

/**
 * Encrypt a phone number for storage
 * @param phoneNumber User's phone number
 * @param encryptionKey Encryption key (should be stored securely)
 */
export function encryptPhoneNumber(phoneNumber: string): string {
  const algorithm = 'aes-256-cbc';
  const key = Buffer.from(process.env.PHONE_ENCRYPTION_KEY || '', 'hex');
  const iv = crypto.randomBytes(16);
  const cipher = crypto.createCipheriv(algorithm, key, iv);
  let encrypted = cipher.update(phoneNumber, 'utf8', 'hex');
  encrypted += cipher.final('hex');
  return `${iv.toString('hex')}:${encrypted}`;
}

/**
 * Decrypt a phone number
 * @param encryptedPhone Encrypted phone number
 * @param encryptionKey Encryption key
 */
export function decryptPhoneNumber(encryptedPhone: string): string {
  const algorithm = 'aes-256-cbc';
  const key = Buffer.from(process.env.PHONE_ENCRYPTION_KEY || '', 'hex');
  const [ivHex, encryptedText] = encryptedPhone.split(':');
  const iv = Buffer.from(ivHex, 'hex');
  const decipher = crypto.createDecipheriv(algorithm, key, iv);
  let decrypted = decipher.update(encryptedText, 'hex', 'utf8');
  decrypted += decipher.final('utf8');
  return decrypted;
}

/**
 * Two-factor authentication methods
 */
export enum TwoFactorMethod {
  APP = 'APP',
  SMS = 'SMS',
}

/**
 * Two-factor authentication status
 */
export enum TwoFactorStatus {
  DISABLED = 'DISABLED',
  ENABLED = 'ENABLED',
  SETUP_PENDING = 'SETUP_PENDING',
}

/**
 * Verify a two-factor authentication 
 */
export async function verifyTwoFactor(
  userId: string,
  token: string,
  method: TwoFactorMethod
): Promise<boolean> {
  const twoFactorAuth = await prisma.twoFactorAuth.findUnique({
    where: { userId },
  });

  if (!twoFactorAuth || twoFactorAuth.status !== TwoFactorStatus.ENABLED) {
    return true; // 2FA not enabled, so verification passes
  }

  // Handle different verification methods
  if (method === TwoFactorMethod.APP && twoFactorAuth.secret) {
    // Verify app-based TOTP
    return verifyTOTP(twoFactorAuth.secret, token);
  } 
  else if (method === TwoFactorMethod.SMS) {
    // Verify SMS code (this would be implemented with a short-lived token stored in Redis)
    // For simplicity, we're assuming SMS codes are stored in a temporary cache system
    const storedCode = await getStoredSMSCode(userId);
    return token === storedCode;
  } 
  else {
    // Check if token is a recovery code
    if (twoFactorAuth.recoveryCodes) {
      const hashedToken = hashRecoveryCode(token);
      const recoveryCodes = JSON.parse(twoFactorAuth.recoveryCodes) as string[];
      
      const codeIndex = recoveryCodes.indexOf(hashedToken);
      if (codeIndex !== -1) {
        // Remove used recovery code
        recoveryCodes.splice(codeIndex, 1);
        await prisma.twoFactorAuth.update({
          where: { userId },
          data: { recoveryCodes: JSON.stringify(recoveryCodes) },
        });
        return true;
      }
    }
  }

  return false;
}

// This would be implemented with a short-lived token stored in Redis or similar
async function getStoredSMSCode(userId: string): Promise<string | null> {
  // In a real implementation, this would fetch from Redis or another cache
  // For now, we're returning null as a placeholder
  return null;
}

/**
 * Setup 2FA for a user
 */
export async function setupTwoFactorAuth(userId: string, method: TwoFactorMethod): Promise<{
  secret?: string;
  recoveryCodes?: string[];
  uri?: string;
  qrCode?: string;
  otpauth?: string;
  phoneNumber?: string;
}> {
  try {
    // Get user info
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        phoneNumber: true,
      }
    });

    if (!user) {
      throw new Error('User not found');
    }

    // Validate phone number if SMS method
    if (method === TwoFactorMethod.SMS && !user.phoneNumber) {
      throw new Error('Phone number is required for SMS authentication');
    }

    // Generate a secret
    const secret = authenticator.generateSecret();

    // Update user with 2FA details (not enabled yet)
    await prisma.user.update({
      where: { id: userId },
      data: {
        twoFactorSecret: secret,
        twoFactorMethod: method,
        twoFactorEnabled: false,
      }
    });

    // For APP method, return data to generate QR code
    if (method === TwoFactorMethod.APP) {
      const appName = 'MelliGold';
      const otpauth = authenticator.keyuri(user.email || userId, appName, secret);
      const qrCode = await qrcode.toDataURL(otpauth);
      
      return {
        secret,
        qrCode,
        otpauth,
        phoneNumber: user.phoneNumber
      };
    }

    // For SMS method, send a test code
    if (method === TwoFactorMethod.SMS && user.phoneNumber) {
      const token = generateToken(secret);
      await sendSMS(user.phoneNumber, `Your MelliGold verification code is: ${token}`);
      
      return {
        secret,
        phoneNumber: user.phoneNumber
      };
    }

    return { secret };
  } catch (error) {
    console.error('Error setting up 2FA:', error);
    throw error;
  }
}

/**
 * Enable 2FA after setup and verification
 */
export async function enableTwoFactorAuth(userId: string): Promise<boolean> {
  const result = await prisma.twoFactorAuth.update({
    where: { userId },
    data: { status: TwoFactorStatus.ENABLED },
  });
  
  return !!result;
}

/**
 * Disable 2FA
 */
export async function disableTwoFactorAuth(userId: string): Promise<boolean> {
  const result = await prisma.twoFactorAuth.update({
    where: { userId },
    data: { 
      status: TwoFactorStatus.DISABLED,
      secret: null,
      recoveryCodes: null,
      phoneNumber: null,
      phoneVerified: false
    },
  });
  
  return !!result;
}

/**
 * Generates a 6-digit token for SMS authentication
 */
function generateToken(secret: string): string {
  return authenticator.generate(secret);
}

/**
 * Sends a verification code via SMS
 */
export async function sendVerificationSMS(userId: string): Promise<boolean> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      phoneNumber: true,
      twoFactorSecret: true,
      twoFactorMethod: true
    }
  });

  if (!user || user.twoFactorMethod !== TwoFactorMethod.SMS || !user.phoneNumber || !user.twoFactorSecret) {
    return false;
  }

  const token = generateToken(user.twoFactorSecret);
  await sendSMS(user.phoneNumber, `Your MelliGold verification code is: ${token}`);
  
  return true;
}

type TwoFactorMethod = 'APP' | 'SMS';

interface SetupTwoFactorParams {
  userId: string;
  method: TwoFactorMethod;
  phoneNumber?: string;
}

interface VerifyTwoFactorParams {
  userId: string;
  code: string;
}

export async function setupTwoFactor({ userId, method, phoneNumber }: SetupTwoFactorParams) {
  try {
    // Generate a secret
    const secret = authenticator.generateSecret();
    
    // For SMS method, validate phone number
    if (method === 'SMS' && !phoneNumber) {
      throw new Error('Phone number is required for SMS method');
    }

    // Save the 2FA configuration
    const twoFactorConfig = await prisma.twoFactorAuth.upsert({
      where: { userId },
      update: {
        method,
        secret,
        phoneNumber: method === 'SMS' ? phoneNumber : null,
        enabled: false, // Not enabled until verified
      },
      create: {
        userId,
        method,
        secret,
        phoneNumber: method === 'SMS' ? phoneNumber : null,
        enabled: false,
      },
    });

    // For APP method, return necessary info for QR code generation
    if (method === 'APP') {
      // Get user info for the authenticator app
      const user = await prisma.user.findUnique({
        where: { id: userId },
        select: { email: true },
      });

      if (!user) {
        throw new Error('User not found');
      }

      const otpAuthUrl = authenticator.keyuri(
        user.email,
        'MelliGold',
        secret
      );

      return {
        secret,
        otpAuthUrl,
      };
    }

    // For SMS method, send the initial code
    if (method === 'SMS' && phoneNumber) {
      await sendSmsCode(userId, phoneNumber, secret);
      return { success: true };
    }

    return { success: true };
  } catch (error) {
    console.error('Error setting up 2FA:', error);
    throw error;
  }
}

export async function verifyTwoFactorCode({ userId, code }: VerifyTwoFactorParams) {
  try {
    // Get the 2FA configuration
    const twoFactorConfig = await prisma.twoFactorAuth.findUnique({
      where: { userId },
    });

    if (!twoFactorConfig) {
      throw new Error('Two-factor authentication not set up');
    }

    // Verify the code
    const isValid = authenticator.verify({
      token: code,
      secret: twoFactorConfig.secret,
    });

    if (isValid) {
      // If this is the first verification, enable 2FA
      if (!twoFactorConfig.enabled) {
        await prisma.twoFactorAuth.update({
          where: { userId },
          data: { enabled: true },
        });
      }
      return true;
    }

    return false;
  } catch (error) {
    console.error('Error verifying 2FA code:', error);
    throw error;
  }
}

export async function disableTwoFactor(userId: string) {
  try {
    await prisma.twoFactorAuth.delete({
      where: { userId },
    });
    return { success: true };
  } catch (error) {
    console.error('Error disabling 2FA:', error);
    throw error;
  }
}

async function sendSmsCode(userId: string, phoneNumber: string, secret: string) {
  // Initialize Twilio client
  const twilioClient = twilio(
    process.env.TWILIO_ACCOUNT_SID,
    process.env.TWILIO_AUTH_TOKEN
  );

  // Generate a code
  const code = authenticator.generate(secret);

  // Send SMS
  await twilioClient.messages.create({
    body: `Your MelliGold verification code is: ${code}`,
    from: process.env.TWILIO_PHONE_NUMBER,
    to: phoneNumber,
  });

  return { success: true };
}

export async function generateTwoFactorCode(userId: string) {
  try {
    // Get the 2FA configuration
    const twoFactorConfig = await prisma.twoFactorAuth.findUnique({
      where: { userId },
    });

    if (!twoFactorConfig) {
      throw new Error('Two-factor authentication not set up');
    }

    // Generate a code
    const code = authenticator.generate(twoFactorConfig.secret);

    // If method is SMS, send the code
    if (twoFactorConfig.method === 'SMS' && twoFactorConfig.phoneNumber) {
      await sendSmsCode(userId, twoFactorConfig.phoneNumber, twoFactorConfig.secret);
    }

    return code;
  } catch (error) {
    console.error('Error generating 2FA code:', error);
    throw error;
  }
}

// Generate a random secret for TOTP
export function generateSecret(): string {
  return crypto.randomBytes(20).toString('hex');
}

// Verify TOTP code
export function verifyTOTP(secret: string, token: string): boolean {
  const totp = new OTPAuth.TOTP({
    issuer: 'MelliGold',
    label: 'MelliGold',
    algorithm: 'SHA1',
    digits: 6,
    period: 30,
    secret: OTPAuth.Secret.fromHex(secret)
  });
  
  // Delta of 1 means we accept codes from the previous and next time step
  return totp.validate({ token, window: 1 }) !== null;
}

// Verify user's 2FA setup
export async function verifyTwoFactorSetup(userId: string, code: string) {
  const twoFactorAuth = await prisma.twoFactorAuth.findUnique({
    where: { userId },
    include: { user: true }
  });
  
  if (!twoFactorAuth) {
    throw new Error('Two-factor authentication not set up');
  }
  
  let isValid = false;
  
  if (twoFactorAuth.method === 'APP') {
    isValid = verifyTOTP(twoFactorAuth.secret, code);
  } else if (twoFactorAuth.method === 'SMS') {
    // Verify SMS code
    if (!twoFactorAuth.tempCode) {
      throw new Error('No verification code has been sent');
    }
    
    // Check if code has expired
    if (twoFactorAuth.tempCodeExpiry && new Date() > twoFactorAuth.tempCodeExpiry) {
      throw new Error('Verification code has expired');
    }
    
    isValid = twoFactorAuth.tempCode === code;
  }
  
  if (isValid) {
    // Mark as verified
    await prisma.twoFactorAuth.update({
      where: { userId },
      data: {
        verified: true,
        tempCode: null,
        tempCodeExpiry: null
      }
    });
    
    return true;
  }
  
  return false;
}

// Generate and send a new SMS code
export async function generateAndSendSMSCode(userId: string) {
  const twoFactorAuth = await prisma.twoFactorAuth.findUnique({
    where: { userId }
  });
  
  if (!twoFactorAuth) {
    throw new Error('Two-factor authentication not set up');
  }
  
  if (twoFactorAuth.method !== 'SMS') {
    throw new Error('SMS method is not enabled for this user');
  }
  
  if (!twoFactorAuth.phoneNumber) {
    throw new Error('No phone number associated with this account');
  }
  
  const code = generateSMSCode();
  const expiry = new Date();
  expiry.setMinutes(expiry.getMinutes() + 10); // Code expires in 10 minutes
  
  // Update the record with the new code
  await prisma.twoFactorAuth.update({
    where: { userId },
    data: {
      tempCode: code,
      tempCodeExpiry: expiry
    }
  });
  
  // Send the SMS
  await sendSMS(
    twoFactorAuth.phoneNumber,
    `Your MelliGold verification code is: ${code}. It expires in 10 minutes.`
  );
  
  return true;
}

// Validate 2FA code during login
export async function validateTwoFactorLogin(userId: string, code: string) {
  const twoFactorAuth = await prisma.twoFactorAuth.findUnique({
    where: { userId }
  });
  
  if (!twoFactorAuth || !twoFactorAuth.verified) {
    throw new Error('Two-factor authentication not set up or not verified');
  }
  
  let isValid = false;
  
  if (twoFactorAuth.method === 'APP') {
    isValid = verifyTOTP(twoFactorAuth.secret, code);
  } else if (twoFactorAuth.method === 'SMS') {
    // For SMS, we need to generate and send a code first
    if (!twoFactorAuth.tempCode) {
      throw new Error('No verification code has been sent');
    }
    
    // Check if code has expired
    if (twoFactorAuth.tempCodeExpiry && new Date() > twoFactorAuth.tempCodeExpiry) {
      throw new Error('Verification code has expired');
    }
    
    isValid = twoFactorAuth.tempCode === code;
    
    // Clear the temp code after successful validation
    if (isValid) {
      await prisma.twoFactorAuth.update({
        where: { userId },
        data: {
          tempCode: null,
          tempCodeExpiry: null
        }
      });
    }
  }
  
  return isValid;
}

/**
 * Connects to the backend API for 2FA operations
 */
export async function connectToBackendAPI() {
  const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';
  
  /**
   * Setup two-factor authentication with the backend API
   */
  export async function setupTwoFactor(
    userId: string, 
    method: TwoFactorMethod,
    phoneNumber?: string
  ): Promise<{
    secret?: string;
    qrCode?: string;
    backupCodes?: string[];
    uri?: string;
  }> {
    try {
      const token = await getAuthToken();
      const endpoint = method === TwoFactorMethod.APP 
        ? `${API_URL}/api/v1/auth/otp/setup`
        : `${API_URL}/api/v1/auth/otp/setup-sms`;
        
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          method: method === TwoFactorMethod.APP ? 'APP' : 'SMS',
          phoneNumber: phoneNumber
        })
      });
      
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.detail || 'Failed to setup 2FA');
      }
      
      const data = await response.json();
      return {
        secret: data.secret,
        qrCode: data.qr_code,
        backupCodes: data.backup_codes,
        uri: data.provisioning_uri
      };
    } catch (error) {
      console.error('Error setting up 2FA with backend:', error);
      throw error;
    }
  }
  
  /**
   * Verify two-factor authentication with the backend API
   */
  export async function verifyTwoFactorSetup(
    userId: string,
    code: string
  ): Promise<boolean> {
    try {
      const token = await getAuthToken();
      const response = await fetch(`${API_URL}/api/v1/auth/otp/verify`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ token: code })
      });
      
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.detail || 'Failed to verify 2FA');
      }
      
      const data = await response.json();
      return data.success;
    } catch (error) {
      console.error('Error verifying 2FA with backend:', error);
      return false;
    }
  }
  
  /**
   * Disable two-factor authentication with the backend API
   */
  export async function disableTwoFactor(
    userId: string,
    code: string
  ): Promise<boolean> {
    try {
      const token = await getAuthToken();
      const response = await fetch(`${API_URL}/api/v1/auth/otp/disable`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ token: code })
      });
      
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.detail || 'Failed to disable 2FA');
      }
      
      const data = await response.json();
      return data.success;
    } catch (error) {
      console.error('Error disabling 2FA with backend:', error);
      return false;
    }
  }
  
  /**
   * Get two-factor authentication status from the backend API
   */
  export async function getTwoFactorStatus(
    userId: string
  ): Promise<{
    enabled: boolean;
    method?: TwoFactorMethod;
    verified?: boolean;
    phoneNumber?: string;
  }> {
    try {
      const token = await getAuthToken();
      const response = await fetch(`${API_URL}/api/v1/auth/otp/status`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.detail || 'Failed to get 2FA status');
      }
      
      const data = await response.json();
      return {
        enabled: data.is_enabled || false,
        method: data.method === 'APP' ? TwoFactorMethod.APP : TwoFactorMethod.SMS,
        verified: data.verified,
        phoneNumber: data.phone_number
      };
    } catch (error) {
      console.error('Error getting 2FA status from backend:', error);
      return { enabled: false };
    }
  }
  
  /**
   * Validate a login with two-factor authentication
   */
  export async function validateTwoFactorLogin(
    userId: string,
    code: string
  ): Promise<boolean> {
    try {
      const token = await getAuthToken();
      const response = await fetch(`${API_URL}/api/v1/auth/otp/validate-login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ token: code })
      });
      
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.detail || 'Failed to validate 2FA login');
      }
      
      const data = await response.json();
      return data.success;
    } catch (error) {
      console.error('Error validating 2FA login with backend:', error);
      return false;
    }
  }
  
  // Helper function to get auth token
  async function getAuthToken() {
    // This would come from your auth provider (e.g., NextAuth.js or Supabase)
    // For example with Next-Auth:
    const session = await fetch('/api/auth/session');
    const data = await session.json();
    return data?.token || '';
  }
} 