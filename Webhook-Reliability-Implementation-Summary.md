# Webhook Reliability Implementation Summary

## Overview

This document outlines the design and implementation of the webhook handling framework in the MelliGold NextGen platform. The framework ensures reliable handling of external service webhooks, critical for proper operation of payment processing, KYC verification, and other third-party integrations.

## Key Features

1. **Idempotency**: Ensures each webhook is processed exactly once, preventing duplicate operations.
2. **Signature Verification**: Validates webhook authenticity using HMAC signatures.
3. **Retry Mechanisms**: Handles transient failures with configurable, exponential backoff retry strategies.
4. **Error Handling**: Comprehensive error handling with proper failure classification.
5. **Monitoring & Logging**: Detailed audit trail and monitoring of webhook processing.
6. **Asynchronous Processing**: Non-blocking webhook handling with background processing.
7. **Circuit Breaker**: Prevents cascading failures if a downstream service is unavailable.

## Implementation Details

### Core Components

1. **Webhook Handler Framework** (`app/core/webhook_handler.py`):
   - Central framework for processing all types of webhooks
   - Provides uniform interface with strong typing using Pydantic models
   - Handles all cross-cutting concerns (idempotency, retry, monitoring)

2. **Service-Specific Handlers**:
   - `app/routers/kyc/webhook.py`: SumSub KYC webhook handler
   - `app/routers/deposit_callback.py`: Zarinpal payment webhook handler

### Idempotency Implementation

Idempotency is achieved through:

1. **Unique Webhook ID**: Each webhook has a unique ID based on its source and event data.
2. **Redis-Based Deduplication**: Webhook IDs are stored in Redis with TTL to prevent reprocessing.
3. **Database-Level Checks**: Additional validation against transaction state.
4. **Distributed Locking**: Prevents concurrent processing of the same webhook.

```python
async def is_duplicate_webhook(webhook_id: str, source: WebhookSource, redis_client: redis.Redis) -> bool:
    key = f"webhook:{source.value}:{webhook_id}"
    exists = await redis_client.exists(key)
    return bool(exists)

async def mark_webhook_processed(webhook_id: str, source: WebhookSource, status: WebhookStatus, 
                                redis_client: redis.Redis, ttl: int = WEBHOOK_IDEMPOTENCY_TTL) -> None:
    key = f"webhook:{source.value}:{webhook_id}"
    value = {
        "status": status.value,
        "processed_at": datetime.utcnow().isoformat(),
    }
    await redis_client.set(key, json.dumps(value), ex=ttl)
```

### Signature Verification

Webhook payloads are verified using HMAC signatures:

1. **Provider-Specific Verification**: Each webhook source has its own verification method.
2. **Secure Secret Management**: Secrets are loaded from environment variables, never hardcoded.
3. **Constant-Time Comparison**: Uses `hmac.compare_digest()` to prevent timing attacks.

```python
async def verify_webhook_signature(payload: bytes, signature: str, source: WebhookSource) -> bool:
    if source not in SIGNATURE_VERIFIERS:
        logger.warning(f"No signature verifier found for webhook source: {source}")
        return False
    
    verifier = SIGNATURE_VERIFIERS[source]
    secret = WEBHOOK_SECRETS[source]
    
    return verifier.verify(payload, signature, secret)
```

### Retry Handling

Failed webhook processing is retried with:

1. **Exponential Backoff**: Increasing delay between retry attempts.
2. **Configurable Retry Limits**: Maximum attempts set per webhook type.
3. **Jitter**: Random delay variance to prevent thundering herd problems.
4. **Persistent Storage**: Failed webhooks stored for later processing.

```python
async def schedule_webhook_retry(webhook: WebhookEvent, redis_client: redis.Redis, 
                                delay: int = WEBHOOK_RETRY_DELAY) -> bool:
    # Check if max attempts reached
    if webhook.attempt >= webhook.max_attempts:
        logger.warning(f"Max retry attempts reached for webhook {webhook.id}")
        webhook.status = WebhookStatus.FAILED
        await store_webhook_record(webhook)
        return False
    
    # Increment attempt counter and schedule retry
    webhook.attempt += 1
    webhook.status = WebhookStatus.RETRYING
    
    # Store in Redis with TTL for retry worker
    retry_key = f"webhook:retry:{webhook.source.value}:{webhook.id}"
    retry_data = webhook.dict()
    retry_data["timestamp"] = retry_data["timestamp"].isoformat()
    await redis_client.set(retry_key, json.dumps(retry_data), ex=delay)
    
    return True
```

### Background Processing

The webhook framework includes:

1. **Retry Worker**: Background process that polls for failed webhooks to retry.
2. **Queue-Based Processing**: Decouples webhook receipt from processing.
3. **Process Isolation**: Ensures one webhook failure doesn't affect others.

```python
async def webhook_retry_worker():
    """Worker to process webhook retries."""
    while True:
        try:
            redis_client = await get_redis()
            retry_keys = await redis_client.keys("webhook:retry:*")
            
            if retry_keys:
                logger.info(f"Found {len(retry_keys)} webhooks to retry")
                
                for key in retry_keys:
                    # Process each retry
                    # ...
            
            await asyncio.sleep(5)
        except Exception as e:
            logger.error(f"Error in webhook retry worker: {str(e)}")
            await asyncio.sleep(30)
```

## Usage Examples

### SumSub KYC Webhook

```python
@router.post("/sumsub")
async def sumsub_webhook(request: Request, background_tasks: BackgroundTasks):
    """Handle SumSub webhook with enhanced reliability."""
    try:
        # Get raw body and headers
        body = await request.body()
        payload = json.loads(body)
        headers = dict(request.headers)
        
        # Process webhook
        success, error = await handle_webhook_request(
            source=WebhookSource.SUMSUB,
            event_type=payload.get("type", "applicantReviewed"),
            payload=payload,
            headers=headers,
            handler=process_sumsub_webhook,
            verify_signature=True,
            signature_header="x-signature"
        )
        
        # Handle result
        if not success:
            logger.warning(f"Failed to process SumSub webhook: {error}")
            return {"success": False, "message": error}
            
        return {"success": True, "message": "Webhook processed successfully"}
        
    except Exception as e:
        logger.error(f"Error handling SumSub webhook: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Error processing webhook")
```

### Zarinpal Payment Callback

```python
@router.get("/zarinpal")
async def zarinpal_callback(request: Request, background_tasks: BackgroundTasks):
    """Handle Zarinpal payment callbacks with enhanced reliability."""
    try:
        # Extract parameters
        params = dict(request.query_params)
        
        # Process as webhook
        payload = {
            "Authority": params.get("Authority"),
            "Status": params.get("Status"),
            "transaction_id": params.get("transaction_id")
        }
        
        # Handle as webhook
        success, error = await handle_webhook_request(
            source=WebhookSource.ZARINPAL,
            event_type="payment_callback",
            payload=payload,
            headers=dict(request.headers),
            handler=process_zarinpal_callback,
            verify_signature=False  # GET callback doesn't have signature
        )
        
        # Redirect user based on result
        if success:
            return RedirectResponse(url=f"{SUCCESS_URL}?transaction_id={params.get('transaction_id')}")
        else:
            return RedirectResponse(url=f"{FAILURE_URL}?error={error}")
        
    except Exception as e:
        logger.error(f"Error handling Zarinpal callback: {str(e)}")
        return RedirectResponse(url=f"{FAILURE_URL}?error=internal_error")
```

## Testing & Monitoring

The webhook framework includes:

1. **Webhook Simulation**: Tools to simulate webhook events for testing.
2. **Monitoring Dashboard**: Tracks webhook processing metrics.
3. **Alerting**: Notifications for repetitive webhook failures.

## Best Practices

1. **Always Implement Idempotency**: Design all webhooks to be safely retried.
2. **Verify Signatures**: Always verify webhook authenticity.
3. **Use Background Processing**: Process webhooks asynchronously to prevent request timeouts.
4. **Log Everything**: Maintain detailed logs of webhook processing.
5. **Monitor Webhook Health**: Track success rates and processing times.
6. **Design for Failure**: Assume webhooks can fail and plan accordingly.
7. **Implement Timeouts**: Set appropriate timeouts for webhook processing.
8. **Return 2xx Quickly**: Acknowledge receipt before processing complex logic.

## Conclusion

The webhook reliability framework ensures that critical external service integrations function reliably even in the face of network issues, service outages, or other transient problems. By implementing proper idempotency, verification, and retry mechanisms, we've created a robust foundation that can be easily extended to support additional webhook sources as needed. 