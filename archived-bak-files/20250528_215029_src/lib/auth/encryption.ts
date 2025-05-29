import * as crypto from 'crypto';

// Get encryption key from environment (32 bytes for AES-256)
const ENCRYPTION_KEY = process.env.ENCRYPTION_KEY || 'default-encryption-key-for-development';

// Ensure the key is the right length
const NORMALIZED_KEY = Buffer.from(ENCRYPTION_KEY.padEnd(32).slice(0, 32));

// Initialization vector length
const IV_LENGTH = 16; // For AES, this is always 16 bytes

/**
 * Encrypt a string using AES-256-CBC
 * @param text Plain text to encrypt
 * @returns Encrypted text as a hex string with IV prepended
 */
export function encrypt(text: string): string {
  // Create a random initialization vector
  const iv = crypto.randomBytes(IV_LENGTH);
  
  // Create cipher using the encryption key and iv
  const cipher = crypto.createCipheriv('aes-256-cbc', NORMALIZED_KEY, iv);
  
  // Encrypt the text
  let encrypted = cipher.update(text, 'utf8', 'hex');
  encrypted += cipher.final('hex');
  
  // Prepend the IV to the encrypted text (needed for decryption)
  return iv.toString('hex') + ':' + encrypted;
}

/**
 * Decrypt a string that was encrypted with the encrypt function
 * @param encryptedText Encrypted text with IV prepended
 * @returns Original plain text
 */
export function decrypt(encryptedText: string): string {
  try {
    // Split the encrypted text into IV and encrypted parts
    const parts = encryptedText.split(':');
    if (parts.length !== 2) {
      throw new Error('Invalid encrypted text format');
    }
    
    const iv = Buffer.from(parts[0], 'hex');
    const encrypted = parts[1];
    
    // Create decipher using the encryption key and iv
    const decipher = crypto.createDecipheriv('aes-256-cbc', NORMALIZED_KEY, iv);
    
    // Decrypt the text
    let decrypted = decipher.update(encrypted, 'hex', 'utf8');
    decrypted += decipher.final('utf8');
    
    return decrypted;
  } catch (error) {
    console.error('Error decrypting text:', error);
    return '';
  }
}

/**
 * Generate a random string of specified length
 * @param length Length of string to generate
 * @returns Random string
 */
export function generateRandomString(length: number = 32): string {
  return crypto.randomBytes(Math.ceil(length / 2))
    .toString('hex')
    .slice(0, length);
}

/**
 * Create a hash of a string using SHA-256
 * @param text Text to hash
 * @returns SHA-256 hash as hex string
 */
export function hashString(text: string): string {
  return crypto.createHash('sha256')
    .update(text)
    .digest('hex');
} 