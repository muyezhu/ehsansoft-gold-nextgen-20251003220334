import * as crypto from 'crypto';
import * as speakeasy from 'speakeasy';
import * as QRCode from 'qrcode';

/**
 * Generate a new TOTP secret
 */
export function generateSecret(): string {
  return speakeasy.generateSecret({
    length: 20,
    name: 'MelliGold',
  }).base32;
}

/**
 * Generate an otpauth URL for QR code generation
 */
export function generateOTPAuthURL(email: string, secret: string, issuer: string = 'MelliGold'): string {
  return `otpauth://totp/${encodeURIComponent(issuer)}:${encodeURIComponent(email)}?secret=${secret}&issuer=${encodeURIComponent(issuer)}`;
}

/**
 * Generate a QR code for the otpauth URL
 */
export async function generateQRCode(otpauthUrl: string): Promise<string> {
  try {
    return await QRCode.toDataURL(otpauthUrl);
  } catch (error) {
    console.error('Error generating QR code:', error);
    throw new Error('Failed to generate QR code');
  }
}

/**
 * Verify a TOTP token against a secret
 */
export function verifyTOTP(token: string, secret: string): boolean {
  return speakeasy.totp.verify({
    secret,
    encoding: 'base32',
    token,
    window: 1, // Allow 1 step before and after for clock drift
  });
}

/**
 * Generate recovery codes for 2FA backup
 */
export function generateRecoveryCodes(count: number = 10, length: number = 10): string[] {
  const codes: string[] = [];
  
  for (let i = 0; i < count; i++) {
    const buffer = crypto.randomBytes(Math.ceil(length / 2));
    const code = buffer.toString('hex').slice(0, length).toUpperCase();
    
    // Format as XXXX-XXXX-XX
    const formattedCode = code.match(/.{1,4}/g)?.join('-') || code;
    codes.push(formattedCode);
  }
  
  return codes;
}

/**
 * Verify a recovery code
 */
export function verifyRecoveryCode(inputCode: string, storedCodes: string[]): boolean {
  // Normalize the input code (remove dashes and uppercase)
  const normalizedInput = inputCode.replace(/-/g, '').toUpperCase();
  
  // Check if the normalized code matches any of the stored codes
  return storedCodes.some(code => {
    const normalizedCode = code.replace(/-/g, '').toUpperCase();
    return normalizedCode === normalizedInput;
  });
}

/**
 * Remove a used recovery code from the list
 */
export function removeUsedRecoveryCode(usedCode: string, storedCodes: string[]): string[] {
  const normalizedUsed = usedCode.replace(/-/g, '').toUpperCase();
  
  return storedCodes.filter(code => {
    const normalizedCode = code.replace(/-/g, '').toUpperCase();
    return normalizedCode !== normalizedUsed;
  });
} 