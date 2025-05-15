"""
Orders service for handling buy/sell operations and trade history
"""
from fastapi import APIRouter, Depends, HTTPException, BackgroundTasks, Query, Path, Header
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from pydantic import BaseModel, Field, validator, condecimal
from typing import List, Dict, Any, Optional, Literal
import uuid
import json
import asyncio
import logging
import hashlib
from datetime import datetime, timedelta
from decimal import Decimal
import redis.asyncio as redis
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy import desc, and_

from app.core.config import settings
from app.models import Order, Notification, WalletTransaction, AutoOrder
from app.core.rate_limit import rate_limit
from app.services.notifications import get_redis_conn, create_notification
from app.middleware.auth import get_current_user
from app.utils.order_processor import process_buy_order, process_sell_order, cancel_order
from app.services.sse import sse_manager
from app.db.session import get_db
from app.models.user import User
from app.models.orders import OrderStatus, OrderType
from app.models.transaction import Transaction, TransactionType, TransactionStatus
from app.models.kyc import KYCVerification, KYCVerificationStatus

# Setup logging
logger = logging.getLogger(__name__)

# Security scheme
security = HTTPBearer()
router = APIRouter(prefix="/orders", tags=["orders"])

# Constants
KYC_REQUIRED_THRESHOLD = Decimal("10000.00")  # IRT threshold requiring KYC
MIN_ORDER_AMOUNT = Decimal("100.00")  # Minimum order amount in IRT
MAX_ORDER_AMOUNT = Decimal("1000000.00")  # Maximum order amount in IRT

# Redis keys
TRADING_STATUS_KEY = "platform:trading:status"
IDEMPOTENCY_KEY_PREFIX = "idempotency:orders:"
ORDER_LOCK_PREFIX = "lock:orders:user:"
IDEMPOTENCY_EXPIRY = 60 * 60 * 24  # 24 hours (in seconds)
ORDER_LOCK_EXPIRY = 30  # 30 seconds

# Order-related models
class OrderCreate(BaseModel):
    """Request for creating a new order."""
    order_type: Literal["buy", "sell"] = Field(..., description="Type of order")
    asset: Literal["XAU", "XAG"] = Field(..., description="Asset to trade")
    quantity: condecimal(ge=0.000001, decimal_places=6) = Field(..., description="Quantity to trade")
    price: Optional[condecimal(ge=0)] = Field(None, description="Price per unit (optional, uses market price if not provided)")
    payment_method: Optional[str] = Field(None, description="Payment method ID for buy orders")
    wallet_address: Optional[str] = Field(None, description="Wallet address for sell proceeds")
    idempotency_key: Optional[str] = Field(None, description="Client-generated unique key to prevent duplicate orders")

    @validator('order_type')
    def validate_order_type(cls, v):
        if v not in ["buy", "sell"]:
            raise ValueError("order_type must be 'buy' or 'sell'")
        return v
    
    @validator('asset')
    def validate_asset(cls, v):
        if v not in ["XAU", "XAG"]:
            raise ValueError("asset must be 'XAU' or 'XAG'")
        return v
    
    @validator('quantity')
    def validate_quantity(cls, v):
        if v <= 0:
            raise ValueError("quantity must be greater than 0")
        return v

class AutoOrderCreate(BaseModel):
    """Request for creating a new automated order."""
    asset: Literal["XAU", "XAG"] = Field(..., description="Asset to trade")
    frequency: Literal["daily", "weekly", "monthly"] = Field(..., description="Order frequency")
    amount: condecimal(ge=10000) = Field(..., description="Amount to invest in each cycle (IRT)")
    start_date: datetime = Field(..., description="Date to start automated orders")
    end_date: Optional[datetime] = Field(None, description="Date to end automated orders (optional)")
    active: bool = Field(True, description="Whether the auto-order is active")

    @validator('asset')
    def validate_asset(cls, v):
        if v not in ["XAU", "XAG"]:
            raise ValueError("asset must be 'XAU' or 'XAG'")
        return v
    
    @validator('frequency')
    def validate_frequency(cls, v):
        if v not in ["daily", "weekly", "monthly"]:
            raise ValueError("frequency must be 'daily', 'weekly', or 'monthly'")
        return v
    
    @validator('amount')
    def validate_amount(cls, v):
        if v <= 0:
            raise ValueError("amount must be greater than 0")
        return v
    
    @validator('end_date')
    def validate_end_date(cls, v, values):
        if v and values.get('start_date') and v <= values['start_date']:
            raise ValueError("end_date must be after start_date")
        return v

class OrderResponse(BaseModel):
    """Response for order operations."""
    order_id: str
    user_id: str
    order_type: str
    asset: str
    quantity: Decimal
    price: Decimal
    total_amount: Decimal
    status: str
    created_at: str
    completed_at: Optional[str] = None
    transaction_id: Optional[str] = None
    payment_method_id: Optional[str] = None
    wallet_address: Optional[str] = None

class OrdersResponse(BaseModel):
    """Response containing multiple orders."""
    orders: List[OrderResponse]
    total: int
    page: int
    page_size: int

class AutoOrderResponse(BaseModel):
    """Response for auto-order operations."""
    auto_order_id: str
    user_id: str
    asset: str
    frequency: str
    amount: Decimal
    start_date: str
    end_date: Optional[str] = None
    active: bool
    created_at: str
    next_execution: str

class AutoOrdersResponse(BaseModel):
    """Response containing multiple auto-orders."""
    auto_orders: List[AutoOrderResponse]
    total: int

async def get_user_id_from_token(token: str) -> str:
    """Extract user_id from JWT token."""
    try:
        import jwt
        payload = jwt.decode(
            token, 
            settings.JWT_SECRET_KEY, 
            algorithms=[settings.JWT_ALGORITHM]
        )
        return payload.get("sub")
    except Exception as e:
        logger.error(f"JWT validation error: {str(e)}")
        raise HTTPException(status_code=401, detail="Invalid token")

async def get_current_gold_price() -> Decimal:
    """Get the current gold price in IRT per gram."""
    # In a real implementation, this would fetch from a price feed
    # For now, return a mock price
    return Decimal("27520000")

async def get_current_silver_price() -> Decimal:
    """Get the current silver price in IRT per gram."""
    # In a real implementation, this would fetch from a price feed
    # For now, return a mock price
    return Decimal("395000")

async def check_wallet_balance(user_id: str, currency: str, amount: Decimal) -> bool:
    """Check if user has sufficient balance in wallet."""
    # In a real implementation, this would check the actual wallet balance
    # For now, always return True for demo purposes
    return True

# Add a helper function to check KYC status for large transactions
async def check_kyc_requirements(user: User, amount: Decimal, db: AsyncSession) -> bool:
    """
    Check if a user meets KYC requirements for a transaction.
    
    Args:
        user: The user making the transaction
        amount: The transaction amount in IRT
        db: Database session
        
    Returns:
        bool: True if KYC requirements are met, False otherwise
        
    Raises:
        HTTPException: If KYC verification is required but not completed
    """
    # For small transactions, no KYC required
    if amount < KYC_REQUIRED_THRESHOLD:
        return True
        
    # For amounts above threshold, check if user has completed KYC
    if user.has_completed_kyc:
        return True
        
    # Check if user has any pending KYC verification
    verification = await KYCVerification.get_by_user_id(db, user.id)
    if verification and verification.status == KYCVerificationStatus.PENDING:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="KYC verification is pending. Please wait for approval before making large transactions."
        )
        
    # No KYC or verification is rejected
    raise HTTPException(
        status_code=status.HTTP_403_FORBIDDEN,
        detail=f"KYC verification required for transactions above {KYC_REQUIRED_THRESHOLD} IRT. Please complete identity verification."
    )

async def acquire_order_lock(redis_client: redis.Redis, user_id: str, asset: str) -> bool:
    """
    Acquire a lock to prevent concurrent order creation for the same user and asset.
    
    Args:
        redis_client: Redis client
        user_id: User ID
        asset: Asset being traded
        
    Returns:
        bool: True if lock was acquired, False otherwise
    """
    lock_key = f"{ORDER_LOCK_PREFIX}{user_id}:{asset}"
    return await redis_client.set(lock_key, "1", nx=True, ex=ORDER_LOCK_EXPIRY)

async def release_order_lock(redis_client: redis.Redis, user_id: str, asset: str) -> None:
    """
    Release the order lock.
    
    Args:
        redis_client: Redis client
        user_id: User ID
        asset: Asset being traded
    """
    lock_key = f"{ORDER_LOCK_PREFIX}{user_id}:{asset}"
    await redis_client.delete(lock_key)

async def generate_idempotency_key(user_id: str, request: OrderCreate) -> str:
    """
    Generate an idempotency key if one was not provided.
    
    Args:
        user_id: User ID
        request: Order creation request
        
    Returns:
        str: Idempotency key
    """
    if request.idempotency_key:
        return request.idempotency_key
        
    # Create a deterministic string from the order details
    content = f"{user_id}:{request.order_type}:{request.asset}:{request.quantity}:{request.price or ''}:{datetime.now().timestamp()}"
    return hashlib.sha256(content.encode()).hexdigest()

async def check_existing_order_with_idempotency(redis_client: redis.Redis, idempotency_key: str) -> Optional[Dict[str, Any]]:
    """
    Check if an order with the given idempotency key already exists.
    
    Args:
        redis_client: Redis client
        idempotency_key: Idempotency key
        
    Returns:
        Optional[Dict[str, Any]]: Existing order data if found, None otherwise
    """
    key = f"{IDEMPOTENCY_KEY_PREFIX}{idempotency_key}"
    existing_order = await redis_client.get(key)
    
    if existing_order:
        try:
            return json.loads(existing_order)
        except json.JSONDecodeError:
            logger.error(f"Invalid JSON in idempotency key {idempotency_key}")
            return None
            
    return None

async def store_order_with_idempotency(redis_client: redis.Redis, idempotency_key: str, order_data: Dict[str, Any]) -> None:
    """
    Store order data with an idempotency key.
    
    Args:
        redis_client: Redis client
        idempotency_key: Idempotency key
        order_data: Order data to store
    """
    key = f"{IDEMPOTENCY_KEY_PREFIX}{idempotency_key}"
    await redis_client.set(key, json.dumps(order_data), ex=IDEMPOTENCY_EXPIRY)

@router.post("", response_model=OrderResponse, status_code=201)
async def create_order(
    request: OrderCreate,
    background_tasks: BackgroundTasks,
    credentials: HTTPAuthorizationCredentials = Depends(security),
    hmac_signature: Optional[str] = Header(None, alias="X-MelliGold-Signature"),
    idempotency_key: Optional[str] = Header(None, alias="X-Idempotency-Key"),
    _: None = Depends(rate_limit(max_requests=10, period=60)),
    db: AsyncSession = Depends(get_db)
):
    """
    Create a new buy or sell order.
    This endpoint:
    1. Validates the request body using Pydantic
    2. Verifies HMAC signature for secure order placement
    3. Uses idempotency keys to prevent duplicate orders
    4. Acquires a lock to prevent race conditions
    5. Creates the order record
    6. Publishes the order to Redis queue for async processing
    7. Returns order details
    
    For buy orders, funds are deducted from the wallet.
    For sell orders, gold is credited after processing.
    """
    user_id = await get_user_id_from_token(credentials.credentials)
    
    # Get Redis client
    from app.core.redis import get_redis_client
    redis_client = await get_redis_client()
    
    # Use idempotency key from header or request body or generate a new one
    effective_idempotency_key = idempotency_key or request.idempotency_key or await generate_idempotency_key(user_id, request)
    
    # Check if this is a duplicate order using the idempotency key
    existing_order = await check_existing_order_with_idempotency(redis_client, effective_idempotency_key)
    if existing_order:
        logger.info(f"Returning existing order for idempotency key {effective_idempotency_key}")
        return OrderResponse(
            order_id=existing_order["id"],
            user_id=existing_order["user_id"],
            order_type=existing_order["order_type"],
            asset=existing_order["asset"],
            quantity=Decimal(str(existing_order["quantity"])),
            price=Decimal(str(existing_order["price"])),
            total_amount=Decimal(str(existing_order["total_amount"])),
            status=existing_order["status"],
            created_at=existing_order["created_at"],
            completed_at=existing_order.get("completed_at"),
            transaction_id=existing_order.get("transaction_id"),
            payment_method_id=existing_order.get("payment_method_id"),
            wallet_address=existing_order.get("wallet_address")
        )
    
    # Try to acquire a lock to prevent concurrent orders for the same user and asset
    lock_acquired = await acquire_order_lock(redis_client, user_id, request.asset)
    if not lock_acquired:
        logger.warning(f"Lock acquisition failed for user {user_id} and asset {request.asset}")
        raise HTTPException(
            status_code=429,
            detail="Another order is already being processed. Please wait a moment and try again."
        )
    
    try:
        # Check if trading is paused
        trading_status_data = await redis_client.get(TRADING_STATUS_KEY)
        if trading_status_data:
            trading_status = json.loads(trading_status_data)
            
            if trading_status.get("is_paused", False):
                restriction_level = trading_status.get("restriction_level", "full")
                reason = trading_status.get("reason", "Trading is currently paused for maintenance.")
                
                # Different behavior based on restriction level
                if restriction_level == "full":
                    # Full trading pause - reject all orders
                    raise HTTPException(
                        status_code=503,
                        detail=reason or "Trading is currently paused. Please try again later."
                    )
                elif restriction_level == "read_only":
                    # Read-only mode - allow viewing but no new orders
                    raise HTTPException(
                        status_code=403,
                        detail="Trading is in read-only mode. You can view current orders but cannot place new ones."
                    )
                elif restriction_level == "amount_limited":
                    # Amount-limited mode - check against max allowed amount
                    max_order_amount = Decimal(str(trading_status.get("max_order_amount", 0)))
                    
                    # Get current price if not provided
                    price = request.price
                    if price is None:
                        if request.asset == "XAU":
                            price = await get_current_gold_price()
                        else:  # XAG
                            price = await get_current_silver_price()
                    
                    # Calculate total amount
                    total_amount = request.quantity * price
                    
                    # Check if order exceeds max allowed amount
                    if total_amount > max_order_amount:
                        raise HTTPException(
                            status_code=403,
                            detail=f"Trading is limited to orders below {max_order_amount} IRT. Your order of {total_amount} IRT exceeds this limit."
                        )
                    
                    # Log that order was allowed despite trading being partially paused
                    logger.info(
                        f"Order allowed despite trading restrictions. "
                        f"Restriction level: {restriction_level}, "
                        f"Max allowed: {max_order_amount}, "
                        f"Order amount: {total_amount}"
                    )
        
        # Verify HMAC signature
        if settings.VERIFY_ORDER_SIGNATURES:
            from app.utils.security import verify_hmac_signature
            
            # Get the raw request body that was used to generate the signature
            request_body_json = json.dumps(request.dict(), sort_keys=True)
            
            # The signature should be a combination of user_id + timestamp + request body
            timestamp = datetime.now().timestamp()
            payload = f"{user_id}-{timestamp}-{request_body_json}"
            
            if not hmac_signature or not await verify_hmac_signature(payload, hmac_signature):
                raise HTTPException(
                    status_code=401,
                    detail="Invalid HMAC signature"
                )
        
        # Get current price if not provided
        price = request.price
        if price is None:
            if request.asset == "XAU":
                price = await get_current_gold_price()
            else:  # XAG
                price = await get_current_silver_price()
        
        # Calculate total amount
        total_amount = request.quantity * price
        
        # Check KYC requirements for large transactions
        current_user = await User.get(id=user_id, db=db)
        await check_kyc_requirements(current_user, total_amount, db)
        
        # Create order record
        order_id = str(uuid.uuid4())
        
        # Start a transaction to wrap wallet debit and order insert
        from sqlalchemy.ext.asyncio import AsyncSession
        from app.services.wallet import debit_wallet_with_advisory_lock
        
        # Begin transaction
        async with db.begin():
            try:
                # For buy orders, we need to debit the wallet first with an advisory lock
                if request.order_type == "buy":
                    # Call debit_wallet_with_advisory_lock to handle the wallet debit with an advisory lock
                    # This prevents race conditions when a user creates multiple concurrent orders
                    wallet_result = await debit_wallet_with_advisory_lock(
                        db=db,
                        user_id=user_id,
                        currency="IRT",  # We debit IRT for buy orders
                        amount=total_amount,
                        reference_id=order_id,
                        description=f"خرید {request.quantity} گرم {request.asset}"
                    )
                    
                    # If we get here, the wallet has been successfully debited with a lock
                    transaction_id = wallet_result["transaction"]["id"]
                else:
                    # For sell orders, we'll handle the asset debit later during processing
                    transaction_id = None
                    
                # Create order in database
                query = """
                INSERT INTO orders (
                    id, user_id, order_type, asset, quantity, price, 
                    total_amount, status, payment_method_id, wallet_address, transaction_id
                ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
                RETURNING id
                """
                
                # Use the connection from the transaction
                # The transaction will be committed at the end of the 'with' block
                conn = await db.connection()
                await conn.execute(
                    query,
                    order_id,
                    user_id,
                    request.order_type,
                    request.asset,
                    float(request.quantity),
                    float(price),
                    float(total_amount),
                    "pending" if request.order_type == "sell" else "processing",
                    request.payment_method,
                    request.wallet_address,
                    transaction_id
                )
                
                # The transaction will be automatically committed here
            except Exception as e:
                # The transaction will be automatically rolled back on exception
                logger.error(f"Error creating order: {str(e)}")
                raise HTTPException(
                    status_code=500,
                    detail="An error occurred while creating the order"
                )
        
        # Prepare order data for response
        order_data = {
            "id": order_id,
            "user_id": user_id,
            "order_type": request.order_type,
            "asset": request.asset,
            "quantity": float(request.quantity),
            "price": float(price),
            "total_amount": float(total_amount),
            "status": "pending" if request.order_type == "sell" else "processing",
            "created_at": datetime.now().isoformat(),
            "payment_method_id": request.payment_method,
            "wallet_address": request.wallet_address,
            "transaction_id": transaction_id
        }
        
        # Store the order data with the idempotency key for future duplicate prevention
        await store_order_with_idempotency(redis_client, effective_idempotency_key, order_data)
        
        # Publish to Redis queue for async processing
        try:
            # Publish order to the appropriate queue
            queue_key = f"queue:orders:{request.order_type}"
            await redis_client.lpush(queue_key, json.dumps(order_data))
            
            # Also publish an event for real-time updates
            event_channel = "events:orders"
            event_data = {
                "type": "order_created",
                "order": order_data
            }
            await redis_client.publish(event_channel, json.dumps(event_data))
            
            logger.info(f"Order {order_id} published to Redis queue: {queue_key}")
        except Exception as e:
            logger.error(f"Error publishing order to Redis: {str(e)}")
            # Don't fail the request, just log the error
            # The order processor will periodically check for new orders in the database
        
        # Send notification to user (async)
        async def send_notification():
            try:
                # Create notification
                notification_id = uuid.uuid4()
                notification_title = "سفارش جدید" if request.order_type == "buy" else "فروش جدید"
                notification_message = f"""
                {'خرید' if request.order_type == 'buy' else 'فروش'} به مقدار {request.quantity} گرم طلا با قیمت {price} ثبت شد.
                """
                
                # Create notification in database
                await create_notification(
                    db=db,
                    user_id=user_id,
                    title=notification_title,
                    message=notification_message,
                    type="order",
                    action_url=f"/customer/orders/{order_id}"
                )
            except Exception as e:
                logger.error(f"Error sending notification: {str(e)}")
        
        background_tasks.add_task(send_notification)
        
        # Publish real-time event
        await sse_manager.publish(
            "admin:orders",
            "order_created",
            {
                "id": str(order_id),
                "user_id": user_id,
                "amount": str(total_amount),
                "status": "pending" if request.order_type == "sell" else "processing",
                "created_at": datetime.now().isoformat(),
            }
        )
        
        return OrderResponse(
            order_id=str(order_id),
            user_id=user_id,
            order_type=request.order_type,
            asset=request.asset,
            quantity=request.quantity,
            price=price,
            total_amount=total_amount,
            status="pending" if request.order_type == "sell" else "processing",
            created_at=datetime.now().isoformat(),
            payment_method_id=request.payment_method,
            wallet_address=request.wallet_address,
            transaction_id=transaction_id
        )
    
    finally:
        # Always release the lock, even if an exception occurred
        await release_order_lock(redis_client, user_id, request.asset)

@router.post("/auto", response_model=AutoOrderResponse, status_code=201)
async def create_auto_order(
    request: AutoOrderCreate,
    credentials: HTTPAuthorizationCredentials = Depends(security),
    _: None = Depends(rate_limit(max_requests=10, period=60))
):
    """
    Create a new automated order.
    This sets up recurring buy orders based on the specified frequency.
    """
    user_id = await get_user_id_from_token(credentials.credentials)
    
    # Calculate next execution date based on frequency
    now = datetime.now()
    next_execution = request.start_date
    if request.start_date < now:
        if request.frequency == "daily":
            next_execution = now + timedelta(days=1)
        elif request.frequency == "weekly":
            next_execution = now + timedelta(days=7)
        else:  # monthly
            # Simple approximation, not handling month boundaries precisely
            next_execution = now + timedelta(days=30)
    
    # Create auto-order record
    auto_order_id = uuid.uuid4()
    
    # In a real implementation, this would be stored in the database
    # For now, just return a mock response
    
    return AutoOrderResponse(
        auto_order_id=str(auto_order_id),
        user_id=user_id,
        asset=request.asset,
        frequency=request.frequency,
        amount=request.amount,
        start_date=request.start_date.isoformat(),
        end_date=request.end_date.isoformat() if request.end_date else None,
        active=request.active,
        created_at=datetime.now().isoformat(),
        next_execution=next_execution.isoformat()
    )

@router.get("", response_model=OrdersResponse)
async def get_orders(
    credentials: HTTPAuthorizationCredentials = Depends(security),
    page: int = Query(1, ge=1),
    page_size: int = Query(10, ge=1, le=100),
    order_type: Optional[str] = Query(None, description="Filter by order type (buy/sell)"),
    asset: Optional[str] = Query(None, description="Filter by asset (XAU/XAG)"),
    status: Optional[str] = Query(None, description="Filter by status"),
    from_date: Optional[datetime] = Query(None, description="Filter by date range (from)"),
    to_date: Optional[datetime] = Query(None, description="Filter by date range (to)"),
    _: None = Depends(rate_limit(max_requests=20, period=60))
):
    """
    Get order history for the authenticated user.
    Can filter by order type, asset, status, and date range.
    """
    user_id = await get_user_id_from_token(credentials.credentials)
    
    # Calculate offset for pagination
    offset = (page - 1) * page_size
    
    # Build filters
    filters = {"user_id": user_id}
    if order_type:
        filters["order_type"] = order_type
    if asset:
        filters["asset"] = asset
    if status:
        filters["status"] = status
    if from_date:
        filters["created_at__gte"] = from_date
    if to_date:
        filters["created_at__lte"] = to_date
    
    # Get total count
    total = await Order.filter(**filters).count()
    
    # Get orders
    orders = await Order.filter(**filters).order_by("-created_at").offset(offset).limit(page_size).all()
    
    result = [
        OrderResponse(
            order_id=str(order.id),
            user_id=user_id,
            order_type=order.order_type,
            asset=order.asset,
            quantity=order.quantity,
            price=order.price,
            total_amount=order.total_amount,
            status=order.status,
            created_at=order.created_at.isoformat(),
            completed_at=order.completed_at.isoformat() if order.completed_at else None,
            transaction_id=order.transaction_id,
            payment_method_id=order.payment_method_id,
            wallet_address=order.wallet_address
        )
        for order in orders
    ]
    
    return OrdersResponse(
        orders=result,
        total=total,
        page=page,
        page_size=page_size
    )

@router.get("/auto", response_model=AutoOrdersResponse)
async def get_auto_orders(
    credentials: HTTPAuthorizationCredentials = Depends(security),
    active_only: bool = Query(False, description="Filter to show only active auto-orders"),
    _: None = Depends(rate_limit(max_requests=20, period=60))
):
    """
    Get automated order configurations for the authenticated user.
    Can filter to show only active auto-orders.
    """
    user_id = await get_user_id_from_token(credentials.credentials)
    
    # In a real implementation, this would query the database
    # For now, return mock data
    auto_orders = [
        AutoOrderResponse(
            auto_order_id=str(uuid.uuid4()),
            user_id=user_id,
            asset="XAU",
            frequency="monthly",
            amount=Decimal("5000000"),
            start_date=(datetime.now() - timedelta(days=30)).isoformat(),
            end_date=(datetime.now() + timedelta(days=365)).isoformat(),
            active=True,
            created_at=(datetime.now() - timedelta(days=30)).isoformat(),
            next_execution=(datetime.now() + timedelta(days=0)).isoformat()
        )
    ]
    
    if active_only:
        auto_orders = [ao for ao in auto_orders if ao.active]
    
    return AutoOrdersResponse(
        auto_orders=auto_orders,
        total=len(auto_orders)
    )

@router.get("/{order_id}", response_model=OrderResponse)
async def get_order(
    order_id: str = Path(..., description="Order ID"),
    credentials: HTTPAuthorizationCredentials = Depends(security),
    _: None = Depends(rate_limit(max_requests=20, period=60))
):
    """
    Get details of a specific order.
    """
    user_id = await get_user_id_from_token(credentials.credentials)
    
    # Find order
    order = await Order.filter(id=order_id, user_id=user_id).first()
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    
    return OrderResponse(
        order_id=str(order.id),
        user_id=user_id,
        order_type=order.order_type,
        asset=order.asset,
        quantity=order.quantity,
        price=order.price,
        total_amount=order.total_amount,
        status=order.status,
        created_at=order.created_at.isoformat(),
        completed_at=order.completed_at.isoformat() if order.completed_at else None,
        transaction_id=order.transaction_id,
        payment_method_id=order.payment_method_id,
        wallet_address=order.wallet_address
    )

@router.patch("/{order_id}/cancel", response_model=OrderResponse)
async def cancel_order(
    order_id: str = Path(..., description="Order ID"),
    background_tasks: BackgroundTasks = None,
    credentials: HTTPAuthorizationCredentials = Depends(security),
    _: None = Depends(rate_limit(max_requests=10, period=60))
):
    """
    Cancel a pending order.
    This can only be done for orders that are still in a 'pending' state.
    """
    user_id = await get_user_id_from_token(credentials.credentials)
    
    # Find order
    order = await Order.filter(id=order_id, user_id=user_id).first()
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    
    # Check if order can be canceled
    if order.status != "pending":
        raise HTTPException(status_code=400, detail="Order cannot be canceled in its current state")
    
    # Update order status
    order.status = "canceled"
    await order.save()
    
    # Send notification
    if background_tasks:
        async def send_notification():
            notification = await Notification.create(
                id=uuid.uuid4(),
                user_id=user_id,
                title="سفارش لغو شد",
                message=f"سفارش شماره {order_id} با موفقیت لغو شد.",
                type="info",
                read=False,
                action_url=f"/trading/{order_id}"
            )
            
            # Publish to Redis stream
            redis_conn = await get_redis_conn()
            stream_key = f"notifications:{user_id}"
            notification_data = {
                "id": str(notification.id),
                "title": notification.title,
                "message": notification.message,
                "type": notification.type,
                "created_at": datetime.now().isoformat(),
                "action_url": notification.action_url
            }
            
            await redis_conn.xadd(
                stream_key,
                {"data": json.dumps(notification_data)},
                maxlen=100
            )
        
        background_tasks.add_task(send_notification)
    
    # Publish real-time event
    await sse_manager.publish(
        "admin:orders",
        "order_updated",
        {
            "id": str(order.id),
            "user_id": order.user_id,
            "amount": str(order.total_amount),
            "status": order.status,
            "updated_at": order.updated_at.isoformat(),
        }
    )
    
    return OrderResponse(
        order_id=str(order.id),
        user_id=user_id,
        order_type=order.order_type,
        asset=order.asset,
        quantity=order.quantity,
        price=order.price,
        total_amount=order.total_amount,
        status=order.status,
        created_at=order.created_at.isoformat(),
        completed_at=order.completed_at.isoformat() if order.completed_at else None,
        transaction_id=order.transaction_id,
        payment_method_id=order.payment_method_id,
        wallet_address=order.wallet_address
    )

@router.patch("/{order_id}/complete", response_model=OrderResponse)
async def complete_order(
    order_id: str = Path(..., description="Order ID"),
    background_tasks: BackgroundTasks = None,
    credentials: HTTPAuthorizationCredentials = Depends(security),
    _: None = Depends(rate_limit(max_requests=10, period=60))
):
    """
    Complete a completed order.
    This can only be done for orders that are in a 'completed' state.
    """
    user_id = await get_user_id_from_token(credentials.credentials)
    
    # Find order
    order = await Order.filter(id=order_id, user_id=user_id).first()
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    
    # Check if order can be completed
    if order.status != "completed":
        raise HTTPException(status_code=400, detail="Order cannot be completed in its current state")
    
    # Update order status
    order.status = "completed"
    await order.save()
    
    # Send notification
    if background_tasks:
        async def send_notification():
            notification = await Notification.create(
                id=uuid.uuid4(),
                user_id=user_id,
                title="سفارش تکمیل شد",
                message=f"سفارش شماره {order_id} با موفقیت تکمیل شد.",
                type="info",
                read=False,
                action_url=f"/trading/{order_id}"
            )
            
            # Publish to Redis stream
            redis_conn = await get_redis_conn()
            stream_key = f"notifications:{user_id}"
            notification_data = {
                "id": str(notification.id),
                "title": notification.title,
                "message": notification.message,
                "type": notification.type,
                "created_at": datetime.now().isoformat(),
                "action_url": notification.action_url
            }
            
            await redis_conn.xadd(
                stream_key,
                {"data": json.dumps(notification_data)},
                maxlen=100
            )
        
        background_tasks.add_task(send_notification)
    
    # Publish real-time event
    await sse_manager.publish(
        "admin:orders",
        "order_completed",
        {
            "id": str(order.id),
            "user_id": order.user_id,
            "amount": str(order.total_amount),
            "status": "COMPLETED",
            "completed_at": order.completed_at.isoformat(),
        }
    )
    
    return OrderResponse(
        order_id=str(order.id),
        user_id=user_id,
        order_type=order.order_type,
        asset=order.asset,
        quantity=order.quantity,
        price=order.price,
        total_amount=order.total_amount,
        status=order.status,
        created_at=order.created_at.isoformat(),
        completed_at=order.completed_at.isoformat(),
        transaction_id=order.transaction_id,
        payment_method_id=order.payment_method_id,
        wallet_address=order.wallet_address
    ) 