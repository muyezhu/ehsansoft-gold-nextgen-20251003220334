import { Redis } from 'ioredis';

// Define transaction interface for use in this service
export interface Transaction {
  id: string;
  userId: string;
  type: string;
  amount: number;
  currency: string;
  status: string;
  reference?: string;
  createdAt: string;
  updatedAt: string;
  metadata?: Record<string, any>;
}

// Create Redis client for publishing
const publisher = new Redis(process.env.REDIS_URL || 'redis://localhost:6379');

// Constants
const TRANSACTION_CHANNEL = 'user-transactions';

/**
 * Service for publishing transaction updates to Redis for real-time notifications
 */
export class TransactionPubSub {
  /**
   * Publish a new transaction event
   * @param userId The user ID the transaction belongs to
   * @param transaction The transaction data
   * @param event The event type (create, update, delete)
   */
  static async publishTransaction(
    userId: string, 
    transaction: Transaction, 
    event: 'create' | 'update' | 'status_change' = 'create'
  ): Promise<void> {
    try {
      const channel = `${TRANSACTION_CHANNEL}:${userId}`;
      const message = JSON.stringify({
        event,
        transaction,
        timestamp: Date.now(),
      });
      
      await publisher.publish(channel, message);
    } catch (error) {
      console.error('Error publishing transaction event:', error);
    }
  }

  /**
   * Publish a batch of transactions (useful for initial data or syncing)
   * @param userId The user ID the transactions belong to
   * @param transactions Array of transaction data
   */
  static async publishTransactionBatch(
    userId: string,
    transactions: Transaction[]
  ): Promise<void> {
    try {
      const channel = `${TRANSACTION_CHANNEL}:${userId}`;
      const message = JSON.stringify({
        event: 'batch',
        transactions,
        timestamp: Date.now(),
      });
      
      await publisher.publish(channel, message);
    } catch (error) {
      console.error('Error publishing transaction batch:', error);
    }
  }

  /**
   * Close the Redis connection (for cleanup)
   */
  static async close(): Promise<void> {
    await publisher.quit();
  }
}

// Export a singleton instance for easy access
export const transactionPubSub = new TransactionPubSub(); 