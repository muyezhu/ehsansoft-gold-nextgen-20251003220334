/**
 * Encryption utilities for sensitive data
 * Uses AES-GCM for authenticated encryption
 */

/**
 * Encrypt sensitive data using AES-GCM
 * 
 * @param data - The data to encrypt
 * @param password - The password or key to use (a strong app-specific key)
 * @returns Base64 encoded encrypted data with IV and auth tag
 */
export async function encryptData(data: string, password: string): Promise<string> {
  try {
    // Convert password to key using PBKDF2
    const encoder = new TextEncoder();
    const passwordKey = await crypto.subtle.importKey(
      'raw',
      encoder.encode(password),
      { name: 'PBKDF2' },
      false,
      ['deriveKey']
    );
    
    // Generate random salt
    const salt = crypto.getRandomValues(new Uint8Array(16));
    
    // Derive an AES-GCM key from the password
    const key = await crypto.subtle.deriveKey(
      {
        name: 'PBKDF2',
        salt,
        iterations: 100000,
        hash: 'SHA-256'
      },
      passwordKey,
      { name: 'AES-GCM', length: 256 },
      false,
      ['encrypt']
    );
    
    // Generate a random IV
    const iv = crypto.getRandomValues(new Uint8Array(12));
    
    // Encrypt the data
    const encryptedData = await crypto.subtle.encrypt(
      {
        name: 'AES-GCM',
        iv
      },
      key,
      encoder.encode(data)
    );
    
    // Combine salt, IV, and encrypted data
    const result = new Uint8Array(salt.length + iv.length + encryptedData.byteLength);
    result.set(salt, 0);
    result.set(iv, salt.length);
    result.set(new Uint8Array(encryptedData), salt.length + iv.length);
    
    // Return as base64 string
    return btoa(String.fromCharCode(...result));
  } catch (error) {
    console.error('Encryption error:', error);
    throw new Error('Failed to encrypt data');
  }
}

/**
 * Decrypt data that was encrypted with encryptData
 * 
 * @param encryptedData - Base64 encoded encrypted data
 * @param password - The same password used for encryption
 * @returns The decrypted data as a string
 */
export async function decryptData(encryptedData: string, password: string): Promise<string> {
  try {
    // Decode the base64 string
    const encryptedBytes = new Uint8Array(
      atob(encryptedData).split('').map(char => char.charCodeAt(0))
    );
    
    // Extract salt, IV, and encrypted data
    const salt = encryptedBytes.slice(0, 16);
    const iv = encryptedBytes.slice(16, 28);
    const data = encryptedBytes.slice(28);
    
    // Convert password to key using PBKDF2
    const encoder = new TextEncoder();
    const passwordKey = await crypto.subtle.importKey(
      'raw',
      encoder.encode(password),
      { name: 'PBKDF2' },
      false,
      ['deriveKey']
    );
    
    // Derive the same AES-GCM key from the password and salt
    const key = await crypto.subtle.deriveKey(
      {
        name: 'PBKDF2',
        salt,
        iterations: 100000,
        hash: 'SHA-256'
      },
      passwordKey,
      { name: 'AES-GCM', length: 256 },
      false,
      ['decrypt']
    );
    
    // Decrypt the data
    const decryptedData = await crypto.subtle.decrypt(
      {
        name: 'AES-GCM',
        iv
      },
      key,
      data
    );
    
    // Convert the decrypted data to a string
    const decoder = new TextDecoder();
    return decoder.decode(decryptedData);
  } catch (error) {
    console.error('Decryption error:', error);
    throw new Error('Failed to decrypt data');
  }
}

/**
 * Masks a sensitive string like a credit card or phone number
 * Only shows the last 4 characters
 * 
 * @param value - The string to mask
 * @returns The masked string
 */
export function maskSensitiveData(value: string): string {
  if (!value || value.length <= 4) {
    return value;
  }
  
  const visiblePart = value.slice(-4);
  const maskedPart = '*'.repeat(value.length - 4);
  
  return maskedPart + visiblePart;
}

/**
 * Encrypts an object field if it exists
 * 
 * @param obj - The object containing the field
 * @param fieldName - The name of the field to encrypt
 * @param encryptionKey - The encryption key to use
 * @returns A new object with the encrypted field
 */
export async function encryptObjectField<T extends Record<string, any>>(
  obj: T,
  fieldName: keyof T,
  encryptionKey: string
): Promise<T> {
  // Clone the object
  const result = { ...obj };
  
  // Encrypt the field if it exists
  if (result[fieldName] && typeof result[fieldName] === 'string') {
    result[fieldName] = await encryptData(result[fieldName] as string, encryptionKey) as any;
  }
  
  return result;
}

/**
 * Decrypts an object field if it exists
 * 
 * @param obj - The object containing the encrypted field
 * @param fieldName - The name of the field to decrypt
 * @param encryptionKey - The encryption key to use
 * @returns A new object with the decrypted field
 */
export async function decryptObjectField<T extends Record<string, any>>(
  obj: T,
  fieldName: keyof T,
  encryptionKey: string
): Promise<T> {
  // Clone the object
  const result = { ...obj };
  
  // Decrypt the field if it exists
  if (result[fieldName] && typeof result[fieldName] === 'string') {
    try {
      result[fieldName] = await decryptData(result[fieldName] as string, encryptionKey) as any;
    } catch (error) {
      console.error(`Failed to decrypt field ${String(fieldName)}:`, error);
      // Keep the encrypted value if decryption fails
    }
  }
  
  return result;
} 