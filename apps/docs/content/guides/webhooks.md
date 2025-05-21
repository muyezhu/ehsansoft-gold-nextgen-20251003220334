---
title: Implementing Webhooks
keywords: [webhooks, integration, events, notifications, real-time]
date: 2023-07-10
---

# Implementing Webhooks

This guide explains how to set up and handle webhook events from the MelliGold platform. Webhooks allow your application to receive real-time notifications about events such as transactions, user updates, and system events.

## What are Webhooks?

Webhooks are HTTP callbacks that deliver notifications to your server when events occur in the MelliGold system. Instead of your application continuously polling our API for changes, webhooks push notifications to your application when events occur.

## Setting Up Webhooks

### 1. Create a Webhook Endpoint

First, create an endpoint in your application to receive webhook events:

```javascript
// Example using Express.js
const express = require('express');
const app = express();

app.post('/webhooks/melligold', express.json(), (req, res) => {
  const event = req.body;
  
  // Verify the webhook signature (see below)
  if (!verifyWebhookSignature(req)) {
    return res.status(401).send('Invalid signature');
  }
  
  // Process the webhook event
  console.log('Received webhook event:', event.type);
  
  // Handle different event types
  switch (event.type) {
    case 'transaction.created':
      handleNewTransaction(event.data);
      break;
    case 'user.updated':
      handleUserUpdate(event.data);
      break;
    // Add more event handlers as needed
  }
  
  // Acknowledge receipt of the webhook
  res.status(200).send('Webhook received');
});

app.listen(3000, () => {
  console.log('Webhook server running on port 3000');
});
```

### 2. Register Your Webhook

Register your webhook URL in the MelliGold developer dashboard:

1. Sign in to your [MelliGold developer account](https://developers.melligold.com)
2. Navigate to the "Webhooks" section
3. Click "Add Webhook"
4. Enter your webhook URL (e.g., `https://your-domain.com/webhooks/melligold`)
5. Select the events you want to receive
6. Save your webhook configuration

### 3. Secure Your Webhook

To ensure webhooks are coming from MelliGold, verify the signature included in each webhook request:

```javascript
function verifyWebhookSignature(req) {
  const signature = req.headers['x-melligold-signature'];
  const timestamp = req.headers['x-melligold-timestamp'];
  const webhookSecret = process.env.MELLIGOLD_WEBHOOK_SECRET;
  
  if (!signature || !timestamp || !webhookSecret) {
    return false;
  }
  
  // Create a string to sign
  const payload = timestamp + '.' + JSON.stringify(req.body);
  
  // Create the HMAC
  const crypto = require('crypto');
  const expectedSignature = crypto
    .createHmac('sha256', webhookSecret)
    .update(payload)
    .digest('hex');
  
  // Compare signatures
  return crypto.timingSafeEqual(
    Buffer.from(signature),
    Buffer.from(expectedSignature)
  );
}
```

## Webhook Event Types

MelliGold webhooks can notify you about various events:

### Transaction Events

- `transaction.created`: A new transaction is created
- `transaction.updated`: A transaction status is updated
- `transaction.completed`: A transaction is completed

### User Events

- `user.created`: A new user is registered
- `user.updated`: A user profile is updated
- `user.verified`: A user completes verification

### Wallet Events

- `wallet.deposit`: Funds are deposited into a wallet
- `wallet.withdrawal`: Funds are withdrawn from a wallet
- `wallet.balance_changed`: A wallet balance changes

## Best Practices

1. **Respond quickly**: Webhook handlers should acknowledge receipt immediately and process events asynchronously
2. **Implement retries**: Be prepared to handle duplicate events due to retries
3. **Use idempotency keys**: Process each event exactly once, even if delivered multiple times
4. **Store event history**: Keep a record of processed events
5. **Implement error handling**: Handle failures gracefully and log errors for debugging

## Testing Webhooks

You can test your webhook integration using the webhook test tool in the developer dashboard:

1. Go to the "Webhooks" section in the developer dashboard
2. Select the webhook you want to test
3. Click "Send Test Event"
4. Choose an event type and customize the payload if needed
5. Send the test event and check your logs to ensure it was received and processed correctly

## Troubleshooting

### Common Issues

1. **Webhook not received**: Check your server logs and firewall settings
2. **Signature verification fails**: Ensure you're using the correct webhook secret
3. **Timeout errors**: Make sure your webhook endpoint responds quickly (within 5 seconds)

### Webhook Logs

You can view the delivery status and response for each webhook event in the developer dashboard:

1. Go to the "Webhooks" section
2. Click on "Delivery History"
3. Find the event you're interested in
4. View the request details, response, and status

## Need Help?

If you encounter issues with webhooks, contact our support team at api-support@melligold.com or open a support ticket in the developer dashboard. 