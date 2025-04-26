"""
Kafka integration module for producing and consuming Kafka messages.
Provides singleton instances for Kafka producers and consumers to ensure
connection pooling and efficient resource usage.
"""
import json
import logging
import os
from typing import Any, Dict, List, Optional, Union, Callable, AsyncGenerator

from aiokafka import AIOKafkaProducer, AIOKafkaConsumer
from aiokafka.errors import KafkaError
from fastapi import FastAPI, Depends
from pydantic import BaseModel

# Configure logger
logger = logging.getLogger(__name__)

# Kafka configuration from environment variables
KAFKA_BOOTSTRAP_SERVERS = os.environ.get("KAFKA_BOOTSTRAP_SERVERS", "localhost:9092")
KAFKA_SECURITY_PROTOCOL = os.environ.get("KAFKA_SECURITY_PROTOCOL", "PLAINTEXT")
KAFKA_SASL_MECHANISM = os.environ.get("KAFKA_SASL_MECHANISM", "PLAIN")
KAFKA_USERNAME = os.environ.get("KAFKA_USERNAME", "")
KAFKA_PASSWORD = os.environ.get("KAFKA_PASSWORD", "")
KAFKA_SSL_CAFILE = os.environ.get("KAFKA_SSL_CAFILE", "")
KAFKA_CLIENT_ID = os.environ.get("KAFKA_CLIENT_ID", "melligold-api")

# Topic definitions
TOPIC_ORDERS_EXECUTED = "orders.executed"
TOPIC_WITHDRAW_REQUEST = "withdraw.request"
TOPIC_USER_ACTIVITY = "user.activity"
TOPIC_PRICE_UPDATES = "prices.updates"


class KafkaMessage(BaseModel):
    """Base model for all Kafka messages"""
    id: str
    timestamp: str
    type: str
    payload: Dict[str, Any]


class OrderExecutedMessage(KafkaMessage):
    """Message model for orders.executed topic"""
    type: str = "order_executed"


class WithdrawRequestMessage(KafkaMessage):
    """Message model for withdraw.request topic"""
    type: str = "withdraw_request"


# Global producer and consumer instances
_producer: Optional[AIOKafkaProducer] = None
_consumers: Dict[str, AIOKafkaConsumer] = {}


async def get_kafka_producer() -> AIOKafkaProducer:
    """
    Get or create a Kafka producer instance.
    This function ensures only one producer is created per process.
    
    Returns:
        AIOKafkaProducer: A configured Kafka producer
    """
    global _producer
    
    if _producer is None:
        # Configure security if using SASL
        sasl_config = None
        ssl_config = None
        
        if KAFKA_SECURITY_PROTOCOL in ("SASL_PLAINTEXT", "SASL_SSL"):
            sasl_config = {
                "sasl_mechanism": KAFKA_SASL_MECHANISM,
                "sasl_plain_username": KAFKA_USERNAME,
                "sasl_plain_password": KAFKA_PASSWORD,
            }
        
        if KAFKA_SECURITY_PROTOCOL in ("SSL", "SASL_SSL") and KAFKA_SSL_CAFILE:
            ssl_config = {"cafile": KAFKA_SSL_CAFILE}
        
        # Create producer with configurations
        _producer = AIOKafkaProducer(
            bootstrap_servers=KAFKA_BOOTSTRAP_SERVERS,
            client_id=KAFKA_CLIENT_ID,
            security_protocol=KAFKA_SECURITY_PROTOCOL,
            sasl_mechanism=KAFKA_SASL_MECHANISM if sasl_config else None,
            ssl_context=ssl_config,
            sasl_plain_username=KAFKA_USERNAME if sasl_config else None,
            sasl_plain_password=KAFKA_PASSWORD if sasl_config else None,
            enable_idempotence=True,  # Ensures exactly-once delivery
            acks="all",  # Wait for all replicas to acknowledge
            max_batch_size=16384,  # 16KB batch size
            compression_type="lz4",  # Enable compression
            value_serializer=lambda v: json.dumps(v).encode("utf-8")
        )
        
        try:
            await _producer.start()
            logger.info("Kafka producer started successfully")
        except Exception as e:
            logger.error(f"Failed to start Kafka producer: {str(e)}")
            _producer = None
            raise
    
    return _producer


async def get_kafka_consumer(
    topic: str,
    group_id: str,
    auto_offset_reset: str = "latest"
) -> AIOKafkaConsumer:
    """
    Get or create a Kafka consumer instance for a specific topic.
    
    Args:
        topic: Kafka topic to consume
        group_id: Consumer group ID
        auto_offset_reset: Offset reset strategy ("earliest" or "latest")
        
    Returns:
        AIOKafkaConsumer: A configured Kafka consumer
    """
    global _consumers
    
    consumer_key = f"{topic}_{group_id}"
    
    if consumer_key not in _consumers:
        # Configure security if using SASL
        sasl_config = None
        ssl_config = None
        
        if KAFKA_SECURITY_PROTOCOL in ("SASL_PLAINTEXT", "SASL_SSL"):
            sasl_config = {
                "sasl_mechanism": KAFKA_SASL_MECHANISM,
                "sasl_plain_username": KAFKA_USERNAME,
                "sasl_plain_password": KAFKA_PASSWORD,
            }
        
        if KAFKA_SECURITY_PROTOCOL in ("SSL", "SASL_SSL") and KAFKA_SSL_CAFILE:
            ssl_config = {"cafile": KAFKA_SSL_CAFILE}
        
        # Create consumer with configurations
        consumer = AIOKafkaConsumer(
            topic,
            bootstrap_servers=KAFKA_BOOTSTRAP_SERVERS,
            client_id=f"{KAFKA_CLIENT_ID}-{group_id}",
            group_id=group_id,
            auto_offset_reset=auto_offset_reset,
            enable_auto_commit=True,
            security_protocol=KAFKA_SECURITY_PROTOCOL,
            sasl_mechanism=KAFKA_SASL_MECHANISM if sasl_config else None,
            ssl_context=ssl_config,
            sasl_plain_username=KAFKA_USERNAME if sasl_config else None,
            sasl_plain_password=KAFKA_PASSWORD if sasl_config else None,
            value_deserializer=lambda v: json.loads(v.decode("utf-8"))
        )
        
        try:
            await consumer.start()
            logger.info(f"Kafka consumer started for topic {topic}, group {group_id}")
            _consumers[consumer_key] = consumer
        except Exception as e:
            logger.error(f"Failed to start Kafka consumer for {topic}: {str(e)}")
            raise
    
    return _consumers[consumer_key]


async def close_kafka_connections():
    """
    Close all Kafka connections. Should be called when the application shuts down.
    """
    global _producer, _consumers
    
    if _producer is not None:
        await _producer.stop()
        _producer = None
        logger.info("Kafka producer stopped")
    
    for consumer_key, consumer in _consumers.items():
        await consumer.stop()
        logger.info(f"Kafka consumer {consumer_key} stopped")
    
    _consumers = {}


async def send_message(
    topic: str,
    value: Dict[str, Any],
    key: Optional[str] = None,
    headers: Optional[List[tuple]] = None,
    partition: Optional[int] = None
) -> bool:
    """
    Send a message to a Kafka topic.
    
    Args:
        topic: Kafka topic
        value: Message value (will be serialized to JSON)
        key: Message key (optional)
        headers: Message headers (optional)
        partition: Specific partition (optional)
        
    Returns:
        bool: True if message was sent successfully, False otherwise
    """
    try:
        producer = await get_kafka_producer()
        
        # Serialize key if provided
        key_bytes = key.encode("utf-8") if key is not None else None
        
        # Send message
        await producer.send_and_wait(
            topic=topic,
            value=value,
            key=key_bytes,
            headers=headers,
            partition=partition
        )
        
        logger.debug(f"Message sent to topic {topic}: {value}")
        return True
    
    except KafkaError as e:
        logger.error(f"Kafka error when sending to {topic}: {str(e)}")
        return False
    
    except Exception as e:
        logger.error(f"General error when sending to {topic}: {str(e)}")
        return False


async def consume_messages(
    topic: str,
    group_id: str,
    auto_offset_reset: str = "latest"
) -> AsyncGenerator[Dict[str, Any], None]:
    """
    Consume messages from a Kafka topic as an async generator.
    
    Args:
        topic: Kafka topic to consume from
        group_id: Consumer group ID
        auto_offset_reset: Offset reset strategy
        
    Yields:
        Dict: Deserialized message value
    """
    consumer = await get_kafka_consumer(topic, group_id, auto_offset_reset)
    
    try:
        async for message in consumer:
            try:
                # Yield the deserialized message value
                yield message.value
            except Exception as e:
                logger.error(f"Error processing message from {topic}: {str(e)}")
    finally:
        # We don't stop the consumer here as it's managed globally
        pass


async def send_order_executed(order_data: Dict[str, Any], user_id: str) -> bool:
    """
    Send an order.executed event to Kafka.
    
    Args:
        order_data: Order data including id, price, quantity, etc.
        user_id: User ID who placed the order
        
    Returns:
        bool: True if message was sent successfully
    """
    return await send_message(
        topic=TOPIC_ORDERS_EXECUTED,
        value=order_data,
        key=user_id
    )


async def send_withdraw_request(transaction: Dict[str, Any]) -> bool:
    """
    Send a withdraw.request event to Kafka.
    
    Args:
        transaction: Transaction data including id, amount, user_id, etc.
        
    Returns:
        bool: True if message was sent successfully
    """
    return await send_message(
        topic=TOPIC_WITHDRAW_REQUEST,
        value=transaction,
        key=str(transaction.get("user_id", ""))
    )


def setup_kafka(app: FastAPI) -> None:
    """
    Set up Kafka connections for the FastAPI application.
    This function doesn't establish connections immediately but
    rather registers events to ensure proper cleanup on shutdown.
    Kafka connections will be established lazily when needed.
    """
    @app.on_event("startup")
    async def register_kafka() -> None:
        # Store Kafka configuration in app state for potential use
        app.state.kafka_bootstrap_servers = KAFKA_BOOTSTRAP_SERVERS
        app.state.kafka_client_id = KAFKA_CLIENT_ID
        logger.info(f"Kafka configured with bootstrap servers: {KAFKA_BOOTSTRAP_SERVERS}")
    
    @app.on_event("shutdown") 
    async def cleanup_kafka() -> None:
        await close_kafka_connections()
        logger.info("Kafka connections closed during shutdown") 