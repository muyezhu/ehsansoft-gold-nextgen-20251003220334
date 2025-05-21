"""
Example usage of the outgoing webhooks service.

This module demonstrates how to use the outgoing webhooks service
to send webhook events to external services reliably.
"""

from typing import Dict, Any

from app.services.outgoing_webhooks import queue_webhook


async def send_user_created_webhook(user_id: str, user_data: Dict[str, Any]) -> str:
    """
    Send a webhook when a user is created.
    
    Args:
        user_id: ID of the created user
        user_data: User data to include in the webhook payload
        
    Returns:
        Webhook ID that can be used for tracking
    """
    # Prepare webhook payload
    # Important: Do not include sensitive information in webhooks
    payload = {
        "event": "user.created",
        "user_id": user_id,
        "data": {
            "email": user_data.get("email"),
            "username": user_data.get("username"),
            "created_at": user_data.get("created_at")
        }
    }
    
    # Define webhook URL based on configuration
    # In a real implementation, this would be configurable per tenant or from settings
    webhook_url = "https://api.example.com/webhooks/user-events"
    
    # Define custom headers for authentication (if needed)
    headers = {
        "X-API-Key": "YOUR_API_KEY_HERE",  # In production, use a proper secret from settings
        "Content-Type": "application/json"
    }
    
    # Queue the webhook for delivery
    webhook_id = await queue_webhook(
        event_type="user.created",
        url=webhook_url,
        payload=payload,
        headers=headers,
        max_retries=5  # Retry up to 5 times with exponential backoff
    )
    
    return webhook_id


async def send_order_status_webhook(order_id: str, status: str, order_data: Dict[str, Any]) -> str:
    """
    Send a webhook when an order status changes.
    
    Args:
        order_id: ID of the order
        status: New status of the order
        order_data: Order data to include in the webhook payload
        
    Returns:
        Webhook ID that can be used for tracking
    """
    # Prepare webhook payload
    payload = {
        "event": "order.status_changed",
        "order_id": order_id,
        "status": status,
        "data": {
            "total_amount": order_data.get("total_amount"),
            "currency": order_data.get("currency"),
            "items_count": order_data.get("items_count"),
            "updated_at": order_data.get("updated_at")
        }
    }
    
    # Define webhook URL based on configuration
    webhook_url = "https://api.example.com/webhooks/order-events"
    
    # Define custom headers for authentication (if needed)
    headers = {
        "X-API-Key": "YOUR_API_KEY_HERE",  # In production, use a proper secret from settings
        "Content-Type": "application/json"
    }
    
    # Queue the webhook for delivery
    webhook_id = await queue_webhook(
        event_type="order.status_changed",
        url=webhook_url,
        payload=payload,
        headers=headers,
        max_retries=3  # Retry up to 3 times (less critical than user events)
    )
    
    return webhook_id


async def send_payment_webhook(payment_id: str, status: str, amount: float, currency: str) -> str:
    """
    Send a webhook when a payment is processed.
    
    Args:
        payment_id: ID of the payment
        status: Status of the payment (succeeded, failed, pending)
        amount: Payment amount
        currency: Payment currency
        
    Returns:
        Webhook ID that can be used for tracking
    """
    # Prepare webhook payload
    payload = {
        "event": "payment.processed",
        "payment_id": payment_id,
        "status": status,
        "amount": amount,
        "currency": currency,
        "processed_at": "2023-01-01T12:00:00Z"  # In real code, use current timestamp
    }
    
    # Define webhook URL based on configuration
    webhook_url = "https://api.example.com/webhooks/payment-events"
    
    # Define custom headers for authentication (if needed)
    headers = {
        "X-API-Key": "YOUR_API_KEY_HERE",  # In production, use a proper secret from settings
        "Content-Type": "application/json"
    }
    
    # Queue the webhook for delivery with high retry count for payment events
    webhook_id = await queue_webhook(
        event_type="payment.processed",
        url=webhook_url,
        payload=payload,
        headers=headers,
        max_retries=10  # Retry up to 10 times (critical financial event)
    )
    
    return webhook_id 