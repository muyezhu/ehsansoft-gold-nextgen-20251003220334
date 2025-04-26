 # Two-Factor Authentication Dependencies

Install the following packages to implement two-factor authentication in the MelliGold platform:

```bash
# Core dependencies
npm install otpauth qrcode twilio @prisma/client react-qr-code

# Type definitions (dev dependencies)
npm install -D @types/qrcode @types/twilio
```

## Environment Variables

Add the following environment variables to your `.env` file:

```
# Twilio SMS credentials
TWILIO_ACCOUNT_SID=your_account_sid
TWILIO_AUTH_TOKEN=your_auth_token
TWILIO_FROM_NUMBER=your_twilio_phone_number

# For development, you can use mock SMS
USE_MOCK_SMS=true
```

## Database Migration

After adding the TwoFactorAuth model to the Prisma schema, run a migration:

```bash
npx prisma migrate dev --name add_two_factor_auth
```

## Dependencies Explanation

- **otpauth**: Library for implementing TOTP (Time-based One-Time Password) authentication
- **qrcode**: For generating QR codes on the server
- **react-qr-code**: For rendering QR codes in React components
- **twilio**: Official Twilio SDK for sending SMS

## Optional Alternatives

- Instead of Twilio, you could use other SMS providers like MessageBird, Vonage (formerly Nexmo), or AWS SNS
- For TOTP, alternative libraries include speakeasy or node-2fa