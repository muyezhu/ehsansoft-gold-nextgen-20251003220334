import { useState, useEffect, useCallback, useRef } from 'react';
import { useSession } from 'next-auth/react';
import { Transaction } from '@/lib/api/wallet';

// Extended transaction interface that includes all transaction types
export interface EnhancedTransaction extends Transaction {
  statusChangedAt?: string;
  isNew?: boolean;
  highlighted?: boolean;
}

interface TransactionUpdate {
  event: 'create' | 'update' | 'status_change' | 'batch';
  transaction?: EnhancedTransaction;
  transactions?: EnhancedTransaction[];
  timestamp: number;
}

interface UseRealtimeTransactionsOptions {
  initialTransactions?: EnhancedTransaction[];
  maxItems?: number;
  autoConnect?: boolean;
  highlightDuration?: number;
}

export function useRealtimeTransactions(options: UseRealtimeTransactionsOptions = {}) {
  const {
    initialTransactions = [],
    maxItems = 50,
    autoConnect = true,
    highlightDuration = 5000, // 5 seconds highlight for new transactions
  } = options;

  const { data: session } = useSession();
  const [transactions, setTransactions] = useState<EnhancedTransaction[]>(initialTransactions);
  const [isConnected, setIsConnected] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const eventSourceRef = useRef<EventSource | null>(null);

  // Cleanup function for the event source
  const cleanup = useCallback(() => {
    if (eventSourceRef.current) {
      eventSourceRef.current.close();
      eventSourceRef.current = null;
      setIsConnected(false);
    }
  }, []);

  // Handler for incoming transaction updates
  const handleTransaction = useCallback((update: TransactionUpdate) => {
    setTransactions(current => {
      let updatedTransactions = [...current];

      switch (update.event) {
        case 'create':
          if (update.transaction) {
            // Add new transaction at the beginning with highlight flag
            const newTransaction = {
              ...update.transaction,
              isNew: true,
              highlighted: true
            };
            updatedTransactions = [newTransaction, ...current];

            // Remove highlight after duration
            setTimeout(() => {
              setTransactions(prevState => 
                prevState.map(tx => 
                  tx.id === newTransaction.id 
                    ? { ...tx, highlighted: false } 
                    : tx
                )
              );
            }, highlightDuration);
          }
          break;

        case 'update':
        case 'status_change':
          if (update.transaction) {
            // Find and update existing transaction
            const index = updatedTransactions.findIndex(tx => tx.id === update.transaction!.id);
            if (index !== -1) {
              // Preserve isNew flag if it exists
              const isNew = updatedTransactions[index].isNew;
              updatedTransactions[index] = {
                ...update.transaction,
                highlighted: true,
                isNew,
                statusChangedAt: new Date().toISOString()
              };

              // Remove highlight after duration
              setTimeout(() => {
                setTransactions(prevState => 
                  prevState.map(tx => 
                    tx.id === update.transaction!.id 
                      ? { ...tx, highlighted: false } 
                      : tx
                  )
                );
              }, highlightDuration);
            }
          }
          break;

        case 'batch':
          if (update.transactions) {
            // Replace all transactions with batch
            updatedTransactions = update.transactions;
          }
          break;
      }

      // Limit to max items
      return updatedTransactions.slice(0, maxItems);
    });
  }, [highlightDuration, maxItems]);

  // Connect to SSE endpoint
  const connect = useCallback(() => {
    if (!session?.user?.id) return;

    cleanup(); // Close any existing connection
    setIsLoading(true);
    setError(null);

    try {
      const eventsUrl = `/api/transactions/real-time`;
      const eventSource = new EventSource(eventsUrl);
      eventSourceRef.current = eventSource;

      eventSource.onopen = () => {
        setIsConnected(true);
        setIsLoading(false);
      };

      eventSource.addEventListener('init', (event) => {
        try {
          const data = JSON.parse(event.data);
          if (data.transactions) {
            setTransactions(data.transactions);
          }
        } catch (err) {
          console.error('Error parsing initial transaction data:', err);
        }
      });

      eventSource.addEventListener('transaction', (event) => {
        try {
          const update = JSON.parse(event.data) as TransactionUpdate;
          handleTransaction(update);
        } catch (err) {
          console.error('Error processing transaction update:', err);
        }
      });

      eventSource.addEventListener('error', (event) => {
        console.error('SSE connection error:', event);
        setError(new Error('Connection error'));
        setIsLoading(false);
        cleanup();
      });
    } catch (err) {
      console.error('Error creating EventSource:', err);
      setError(err instanceof Error ? err : new Error(String(err)));
      setIsLoading(false);
    }

    return cleanup;
  }, [session?.user?.id, cleanup, handleTransaction]);

  // Connect on mount if autoConnect is true
  useEffect(() => {
    if (autoConnect) {
      const cleanupFn = connect();
      return () => {
        cleanupFn?.();
      };
    }
  }, [autoConnect, connect]);

  // Disconnect when component unmounts
  useEffect(() => {
    return cleanup;
  }, [cleanup]);

  return {
    transactions,
    isConnected,
    isLoading,
    error,
    connect,
    disconnect: cleanup,
    // Helper method to manually add a transaction (for testing or local updates)
    addTransaction: useCallback((transaction: EnhancedTransaction) => {
      handleTransaction({
        event: 'create',
        transaction,
        timestamp: Date.now()
      });
    }, [handleTransaction])
  };
} 