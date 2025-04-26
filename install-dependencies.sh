#!/bin/bash

# Install pnpm if not already installed
if ! command -v pnpm &> /dev/null; then
    echo "Installing pnpm..."
    npm install -g pnpm
fi

# Navigate to the project root
cd "$(dirname "$0")"

# Install dependencies using pnpm
echo "Installing dependencies with pnpm..."
pnpm install otpauth qrcode twilio @prisma/client react-qr-code kavenegar

# Install dev dependencies
echo "Installing dev dependencies..."
pnpm install -D @types/qrcode @types/twilio

# Run Prisma migration
echo "Running Prisma migration..."
cd apps/web
pnpm exec prisma migrate dev --name add_two_factor_auth

echo "Dependencies installation completed successfully!" 