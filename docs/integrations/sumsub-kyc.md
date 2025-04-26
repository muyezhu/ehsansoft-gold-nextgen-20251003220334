# SumSub KYC Integration Guide

This guide explains how to set up and use the SumSub KYC (Know Your Customer) integration in the MelliGold NextGen platform.

## Overview

SumSub is a platform for identity verification that helps businesses verify their customers' identities. MelliGold NextGen uses SumSub to:

1. Verify user identities through document and biometric checks
2. Comply with regulatory requirements
3. Prevent fraud
4. Streamline the user verification process

## Setup Requirements

### 1. SumSub Account

- Create a SumSub account at https://sumsub.com
- Contact SumSub sales to get an account appropriate for your verification needs
- Create an application in the SumSub dashboard

### 2. API Credentials

After creating an application, obtain the following credentials:

- App Token: Used for authentication with SumSub API
- Secret Key: Used for signing API requests
- Webhook Secret: Used for validating webhook requests

### 3. Environment Configuration

Add the following environment variables to your `.env` file:

```
SUMSUB_API_URL=https://api.sumsub.com
SUMSUB_APP_TOKEN=your_app_token
SUMSUB_SECRET_KEY=your_secret_key
SUMSUB_WEBHOOK_SECRET=your_webhook_secret
```

### 4. Required Packages

The following packages are required:

- Backend: `httpx` for API requests
- Frontend: `@sumsub/websdk-react` for the WebSDK

## Implementation Details

### Backend Components

1. **KYC Service** (`app/services/kyc.py`):
   - Handles communication with SumSub API
   - Generates access tokens for WebSDK
   - Processes webhook events
   - Manages verification status

2. **KYC Models** (`app/models/kyc.py`):
   - `KYCDocument`: Stores document information
   - `KYCVerification`: Tracks verification status

3. **KYC API** (`app/api/v1/kyc.py`):
   - Exposes endpoints for token generation
   - Provides verification status
   - Handles SumSub webhooks
   - Includes admin endpoints for verification management

### Frontend Components

1. **Identity Verification Page** (`app/security/identity-verification/page.tsx`):
   - Integrates SumSub WebSDK
   - Displays verification status
   - Handles token refresh
   - Provides user feedback

2. **WebSDK Integration**:
   - Uses SumSub WebSDK React component
   - Handles SDK events and callbacks
   - Manages the verification flow

## Webhook Setup

1. In the SumSub dashboard, set up a webhook pointing to:
   ```
   https://your-domain.com/api/v1/kyc/webhook
   ```

2. Select the following events:
   - `applicantCreated`
   - `applicantPending`
   - `applicantReviewed`
   - `applicantApproved`
   - `applicantRejected`

3. Configure a secret in SumSub dashboard and add it to your environment variables

## User Flow

1. User navigates to the identity verification page
2. Backend generates an access token for SumSub
3. SumSub WebSDK loads in the browser
4. User goes through the verification steps:
   - Provides personal information
   - Uploads identity documents
   - Takes a selfie
5. SumSub processes the verification
6. Webhook notifies the backend about verification status
7. Backend updates user's verification status
8. User sees updated status on the verification page

## Admin Review

Admins can review verification requests through:

1. `/admin/kyc` page in the frontend
2. API endpoints for fetching verification data
3. Direct access to SumSub dashboard for detailed review

## Testing

For testing purposes, SumSub provides a sandbox environment:

1. Set `SUMSUB_API_URL` to `https://api.sumsub.com` for production or 
   `https://test-api.sumsub.com` for sandbox
2. Use the test documents provided by SumSub for verification testing

## Troubleshooting

Common issues:

1. **Invalid Signature Errors**: Check that your secret key is correct and properly formatted
2. **Token Generation Failures**: Verify that your app token is valid
3. **Webhook Issues**: Ensure the webhook URL is accessible and the secret is correct

## References

- [SumSub Documentation](https://developers.sumsub.com/)
- [SumSub WebSDK Documentation](https://developers.sumsub.com/websdk/index.html)
- [SumSub API Reference](https://developers.sumsub.com/api-reference/) 