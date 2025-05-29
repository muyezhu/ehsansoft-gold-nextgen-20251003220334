"use client";

/**
 * This utility provides functions for Auth0 Passwordless SMS authentication
 * to replace Supabase OTP functionality
 */

import { initializeAuth0Client } from '@/lib/auth/auth0Client';
import type { Auth0Client } from '@auth0/auth0-spa-js';

/**
 * Send a verification code to the user's phone number
 * @param phoneNumber Phone number to send the code to
 * @returns Promise resolving to success status and message
 */
export async function sendVerificationCode(phoneNumber: string): Promise<{ success: boolean; message?: string; expiresIn?: number }> {
  try {
    // Format phone number to ensure it has international format
    const formattedPhone = formatPhoneNumber(phoneNumber);
    
    // Make an API call to Auth0's passwordless endpoint
    const response = await fetch(`${process.env.NEXT_PUBLIC_AUTH0_DOMAIN}/passwordless/start`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        client_id: process.env.NEXT_PUBLIC_AUTH0_CLIENT_ID,
        connection: 'sms',
        phone_number: formattedPhone,
        send: 'code'
      })
    });

    if (!response.ok) {
      const error = await response.json();
      console.error('Failed to send verification code:', error);
      return { 
        success: false, 
        message: error.error_description || 'Failed to send verification code'
      };
    }

    return { 
      success: true, 
      message: 'Verification code sent successfully',
      expiresIn: 120 // Default 2 minutes expiry
    };
  } catch (error) {
    console.error('Error sending verification code:', error);
    return { 
      success: false, 
      message: 'An unexpected error occurred. Please try again.'
    };
  }
}

/**
 * Verify an SMS code and authenticate the user
 * @param phoneNumber Phone number that received the code
 * @param code Verification code to verify
 * @returns Promise resolving to success status and message
 */
export async function verifyCode(phoneNumber: string, code: string): Promise<{ 
  success: boolean; 
  message?: string; 
  verifiedAt?: string;
  token?: string;
}> {
  try {
    // Format phone number to ensure it has international format
    const formattedPhone = formatPhoneNumber(phoneNumber);
    
    // Initialize Auth0 client
    let auth0Client: Auth0Client;
    try {
      auth0Client = await initializeAuth0Client();
    } catch (err) {
      console.error('Failed to initialize Auth0 client:', err);
      return {
        success: false,
        message: 'Authentication service unavailable. Please try again later.'
      };
    }
    
    // Verify the OTP code with Auth0
    try {
      // The Auth0 passwordless verification flow requires the user to login with the code
      await auth0Client.loginWithVerification({
        connection: 'sms',
        phoneNumber: formattedPhone,
        verificationCode: code
      });
      
      // If we get here, the verification was successful
      // Get ID token to confirm identity
      const token = await auth0Client.getIdTokenClaims();
      
      // Get authentication timestamp
      const verifiedAt = new Date().toISOString();
      
      return {
        success: true,
        message: 'Phone number verified successfully',
        verifiedAt,
        token: token?.__raw
      };
    } catch (error: any) {
      console.error('Failed to verify code:', error);
      return {
        success: false,
        message: error.message || 'Invalid verification code'
      };
    }
  } catch (error) {
    console.error('Error verifying code:', error);
    return {
      success: false,
      message: 'An unexpected error occurred. Please try again.'
    };
  }
}

/**
 * Format a phone number to ensure it has the correct international format
 * @param phoneNumber Phone number to format
 * @returns Formatted phone number
 */
function formatPhoneNumber(phoneNumber: string): string {
  // Remove any non-numeric characters except the + sign
  let formatted = phoneNumber.replace(/[^\d+]/g, '');
  
  // If the number doesn't start with +, assume it's a local number and add +98 (Iran) prefix
  if (!formatted.startsWith('+')) {
    // If it starts with 0, remove it before adding the country code
    if (formatted.startsWith('0')) {
      formatted = formatted.substring(1);
    }
    formatted = `+98${formatted}`;
  }
  
  return formatted;
}

// Helper function to get Auth0 client instance
export async function getAuth0Client(): Promise<Auth0Client> {
  try {
    return await initializeAuth0Client();
  } catch (error) {
    console.error('Failed to get Auth0 client:', error);
    throw error;
  }
} 