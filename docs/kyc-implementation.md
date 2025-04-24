# KYC/AML Implementation with SumSub

This document describes the implementation of Know Your Customer (KYC) and Anti-Money Laundering (AML) features in the MelliGold NextGen platform using SumSub.

## Overview

The KYC/AML implementation allows users to verify their identity by submitting their identification documents through a secure and user-friendly interface. The verification process is handled by SumSub, a leading global provider of identity verification services.

## Components

The implementation consists of several components:

1. **Backend API Service**: Handles communication with SumSub API
2. **Frontend Integration**: Provides UI for users to submit their documents
3. **Webhook Handling**: Processes verification status updates from SumSub

## Backend API Service

The backend service is implemented in `apps/api/app/services/kyc.py` and provides the following endpoints:

- `GET /kyc/status`: Get the current verification status for a user
- `POST /kyc/token`: Generate a SumSub access token for frontend SDK
- `POST /kyc/webhook`: Receive webhook notifications from SumSub
- `POST /kyc/documents`: Direct document upload endpoint (alternative to SDK)

The service communicates with SumSub API to create applicants, generate access tokens, and process verification results.

## Frontend Integration

The frontend integration is implemented in `apps/web/src/app/security/identity-verification/page.tsx` and provides:

- A user interface for identity verification
- Integration with SumSub Web SDK
- Status display for pending, approved, and rejected verifications
- Support for retrying verification if rejected

The frontend also includes API routes to communicate with the backend:

- `apps/web/src/app/api/kyc/status/route.ts`: Get verification status
- `apps/web/src/app/api/kyc/token/route.ts`: Get SumSub access token
- `apps/web/src/app/api/kyc/webhook/route.ts`: Forward webhooks to backend

## Webhook Handling

SumSub sends webhook notifications when there is a change in the verification status of an applicant. These webhooks are received by the backend and processed to update the user's verification status.

The webhook endpoint validates the signature from SumSub to ensure the request is legitimate.

## Configuration

SumSub configuration is stored in environment variables:

- `SUMSUB_APP_TOKEN`: SumSub application token
- `SUMSUB_SECRET_KEY`: SumSub secret key for API signing
- `SUMSUB_WEBHOOK_SECRET`: Secret for webhook signature validation

## User Flow

1. User navigates to the identity verification page
2. Frontend fetches user's current verification status
3. If not verified:
   - Frontend requests a SumSub access token from backend
   - SumSub SDK is initialized with the token
   - User submits identification documents through SumSub interface
4. SumSub processes the documents and sends verification results via webhook
5. Backend updates user's verification status based on webhook data
6. User is notified of verification status change

## Security Considerations

- All communication with SumSub API is signed with HMAC-SHA256
- Webhook requests are validated to ensure they come from SumSub
- Sensitive user data is handled according to data protection regulations
- Access tokens for SumSub SDK are short-lived and user-specific

## Limitations and Future Improvements

- Add support for more document types
- Implement ID document liveness detection
- Add manual review process for rejected verifications
- Implement periodic re-verification for high-value accounts

## Testing

To test the implementation:

1. Use SumSub sandbox environment
2. Test with various document types and quality levels
3. Verify webhook handling with mock webhook events
4. Test error scenarios and edge cases

## References

- [SumSub API Documentation](https://developers.sumsub.com/)
- [SumSub Web SDK Documentation](https://developers.sumsub.com/sdk-web/) 