import * as OTPAuth from 'otpauth';
import * as QRCode from 'qrcode';
import twilio from 'twilio';
import { prisma } from '../db';
import { nanoid } from 'nanoid/async';
import { TwoFactorMethod } from '@prisma/client';

// Configuration
const ISSUER = 'MelliGold';
const PERIOD = 30; // seconds
const DIGITS = 6;
const ALGORITHM = 'SHA1';
const RECOVERY_CODE_COUNT = 10;
const RECOVERY_CODE_LENGTH = 10;
const MAX_FAILED_ATTEMPTS = 5;
const ATTEMPT_WINDOW = 15 * 60 * 1000; // 15 minutes

// Generate recovery codes with secure characters
const generateRecoveryCode = () => nanoid(RECOVERY_CODE_LENGTH);

// Initialize Twilio client
const twilioClient = process.env.TWILIO_ACCOUNT_SID && process.env.TWILIO_AUTH_TOKEN
  ? twilio(process.env.TWILIO_ACCOUNT_SID, process.env.TWILIO_AUTH_TOKEN)
  : null;

// Kavenegar setup for SMS (Iranian SMS provider)
async function sendKavenegarSMS(phoneNumber: string, message: string): Promise<boolean> {
  try {
    const Kavenegar = require('kavenegar');
    const api = Kavenegar.KavenegarApi({
      apikey: process.env.KAVENEGAR_API_KEY
    });
    
    return new Promise((resolve, reject) => {
      api.Send({
        message,
        sender: process.env.KAVENEGAR_SENDER,
        receptor: phoneNumber
      }, (response: any, status: any) => {
        if (status === 200) {
          resolve(true);
        } else {
          reject(new Error(`Failed to send SMS: ${status}`));
        }
      });
    });
  } catch (error) {
    console.error('Kavenegar SMS error:', error);
    return false;
  }
}

export const twoFactorService = {
  /**
   * Generate a new secret key for TOTP
   */
  generateSecret(userId: string, userName: string): string {
    // Create a new TOTP instance with a new random secret
    const totp = new OTPAuth.TOTP({
      issuer: ISSUER,
      label: userName,
      algorithm: ALGORITHM,
      digits: DIGITS,
      period: PERIOD,
      secret: OTPAuth.Secret.generate()
    });
    
    return totp.secret.base32;
  },

  /**
   * Generate a QR code for the TOTP secret
   */
  async generateQRCode(secret: string, userName: string): Promise<string> {
    const totp = new OTPAuth.TOTP({
      issuer: ISSUER,
      label: userName,
      algorithm: ALGORITHM,
      digits: DIGITS,
      period: PERIOD,
      secret: OTPAuth.Secret.fromBase32(secret)
    });

    const uri = totp.toString();
    try {
      return await QRCode.toDataURL(uri);
    } catch (error) {
      console.error('QR code generation error:', error);
      throw new Error('Failed to generate QR code');
    }
  },

  /**
   * Verify a TOTP token
   */
  verifyToken(secret: string, token: string): boolean {
    try {
      const totp = new OTPAuth.TOTP({
        issuer: ISSUER,
        label: 'User',
        algorithm: ALGORITHM,
        digits: DIGITS,
        period: PERIOD,
        secret: OTPAuth.Secret.fromBase32(secret)
      });

      // Verify the token with a small window to account for time drift
      const delta = totp.validate({ token, window: 1 });
      return delta !== null;
    } catch (error) {
      console.error('TOTP verification error:', error);
      return false;
    }
  },

  /**
   * Generate recovery codes for a user
   */
  async generateRecoveryCodes(): Promise<string[]> {
    const codes = [];
    for (let i = 0; i < RECOVERY_CODE_COUNT; i++) {
      codes.push(await generateRecoveryCode());
    }
    return codes;
  },

  /**
   * Verify a recovery code
   */
  async verifyRecoveryCode(userId: string, code: string): Promise<boolean> {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { twoFactorRecoveryCodes: true }
    });

    if (!user) return false;

    const codeIndex = user.twoFactorRecoveryCodes.indexOf(code);
    if (codeIndex === -1) return false;

    // Remove the used code
    const updatedCodes = [...user.twoFactorRecoveryCodes];
    updatedCodes.splice(codeIndex, 1);

    await prisma.user.update({
      where: { id: userId },
      data: { twoFactorRecoveryCodes: updatedCodes }
    });

    return true;
  },

  /**
   * Send a verification code via SMS
   */
  async sendSMSCode(userId: string, phoneNumber: string): Promise<boolean> {
    // Generate a 6-digit code
    const code = Math.floor(100000 + Math.random() * 900000).toString();
    
    // Store the code temporarily (in a real implementation, this would be better hashed and stored securely)
    // This is a simplified version for demonstration
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes expiry
    
    await prisma.$executeRaw`
      UPDATE "User" 
      SET "temporarySMSCode" = ${code}, "temporarySMSCodeExpiry" = ${expiresAt} 
      WHERE id = ${userId}
    `;
    
    const message = `Your MelliGold verification code is: ${code}. It expires in 10 minutes.`;
    
    // Try Twilio first
    if (twilioClient) {
      try {
        await twilioClient.messages.create({
          body: message,
          to: phoneNumber,
          from: process.env.TWILIO_PHONE_NUMBER
        });
        return true;
      } catch (error) {
        console.error('Twilio SMS error:', error);
        // Fall back to Kavenegar if Twilio fails
      }
    }
    
    // Try Kavenegar as fallback
    return await sendKavenegarSMS(phoneNumber, message);
  },

  /**
   * Verify an SMS code
   */
  async verifySMSCode(userId: string, code: string): Promise<boolean> {
    const user = await prisma.$queryRaw`
      SELECT "temporarySMSCode", "temporarySMSCodeExpiry" 
      FROM "User" 
      WHERE id = ${userId}
    `;
    
    if (!user || !user[0]) return false;
    
    const { temporarySMSCode, temporarySMSCodeExpiry } = user[0];
    
    if (!temporarySMSCode || !temporarySMSCodeExpiry) return false;
    if (new Date() > new Date(temporarySMSCodeExpiry)) return false;
    if (temporarySMSCode !== code) return false;
    
    // Clear the code after successful verification
    await prisma.$executeRaw`
      UPDATE "User" 
      SET "temporarySMSCode" = NULL, "temporarySMSCodeExpiry" = NULL 
      WHERE id = ${userId}
    `;
    
    return true;
  },

  /**
   * Log an authentication attempt
   */
  async logAuthAttempt(userId: string, ip: string, userAgent: string, successful: boolean): Promise<void> {
    await prisma.twoFactorAttempt.create({
      data: {
        userId,
        ip,
        userAgent,
        successful
      }
    });

    // If failed, check for too many failed attempts
    if (!successful) {
      const recentAttempts = await prisma.twoFactorAttempt.count({
        where: {
          userId,
          successful: false,
          createdAt: {
            gte: new Date(Date.now() - ATTEMPT_WINDOW)
          }
        }
      });

      if (recentAttempts >= MAX_FAILED_ATTEMPTS) {
        // Optionally lock the account or require additional verification
        console.warn(`User ${userId} has too many failed 2FA attempts`);
      }
    }
  },

  /**
   * Enable 2FA for a user
   */
  async enableTwoFactor(userId: string, secret: string, method: TwoFactorMethod = 'APP'): Promise<string[]> {
    const recoveryCodes = await this.generateRecoveryCodes();
    
    await prisma.user.update({
      where: { id: userId },
      data: {
        twoFactorEnabled: true,
        twoFactorSecret: secret,
        twoFactorMethod: method,
        twoFactorRecoveryCodes: recoveryCodes
      }
    });
    
    return recoveryCodes;
  },

  /**
   * Disable 2FA for a user
   */
  async disableTwoFactor(userId: string): Promise<void> {
    await prisma.user.update({
      where: { id: userId },
      data: {
        twoFactorEnabled: false,
        twoFactorSecret: null,
        twoFactorRecoveryCodes: []
      }
    });
  },

  /**
   * Add a backup phone number
   */
  async addBackupPhone(userId: string, phoneNumber: string): Promise<string> {
    const backup = await prisma.twoFactorBackup.create({
      data: {
        userId,
        phoneNumber,
        isVerified: false
      }
    });
    
    return backup.id;
  },

  /**
   * Verify a backup phone number
   */
  async verifyBackupPhone(backupId: string): Promise<void> {
    await prisma.twoFactorBackup.update({
      where: { id: backupId },
      data: { isVerified: true }
    });
  }
}; 