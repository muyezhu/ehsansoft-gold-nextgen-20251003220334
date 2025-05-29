import React, { useState, useEffect, useMemo } from "react";
import { useRealtimeTransactions, EnhancedTransaction } from "@/hooks/useRealtimeTransactions";
import { format } from "date-fns";
import { AnimatePresence, motion } from "framer-motion";
import { useSession } from "next-auth/react";
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { RefreshCcw, ArrowUp, ArrowDown, AlertCircle } from "lucide-react";
import { cn } from "@/lib/utils";

interface RealtimeTransactionsProps {
  className?: string;
  compact?: boolean;
  maxItems?: number;
  title?: string;
  description?: string;
}

export function RealtimeTransactions({
  className,
  compact = false,
  maxItems = 10,
  title = "Transaction Activity",
  description = "Real-time updates of your transaction activity",
}: RealtimeTransactionsProps) {
  const { data: session } = useSession();
  const [testMode, setTestMode] = useState(false);

  // Use our real-time transactions hook
  const {
    transactions,
    isConnected,
    isLoading,
    error,
    connect,
    disconnect,
    addTransaction,
  } = useRealtimeTransactions({
    maxItems,
    autoConnect: !!session?.user,
  });

  // Generate a random transaction for testing
  const generateTestTransaction = () => {
    const types = ["DEPOSIT", "WITHDRAWAL", "TRADE"];
    const statuses = ["PENDING", "COMPLETED"];
    
    const randomType = types[Math.floor(Math.random() * types.length)];
    const randomStatus = statuses[Math.floor(Math.random() * statuses.length)];
    const randomAmount = parseFloat((Math.random() * 1000).toFixed(2));
    
    const transaction: EnhancedTransaction = {
      id: `test-${Date.now()}`,
      walletId: "test-wallet",
      type: randomType as any,
      amount: randomAmount,
      currency: randomType === "TRADE" ? "GOLD" : "FIAT",
      status: randomStatus as any,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    
    addTransaction(transaction);
  };

  // Add test transaction every 5 seconds in test mode
  useEffect(() => {
    if (testMode) {
      const interval = setInterval(generateTestTransaction, 5000);
      return () => clearInterval(interval);
    }
  }, [testMode]);

  // Format transaction amount with currency
  const formatAmount = (transaction: EnhancedTransaction) => {
    if (transaction.currency === "GOLD") {
      return `${transaction.amount.toFixed(4)} g`;
    } else {
      return `$${transaction.amount.toFixed(2)}`;
    }
  };

  // Get appropriate status badge for each transaction
  const getStatusBadge = (status: string) => {
    switch (status) {
      case "COMPLETED":
        return <Badge variant="success">Completed</Badge>;
      case "PENDING":
        return <Badge variant="outline">Pending</Badge>;
      case "FAILED":
        return <Badge variant="destructive">Failed</Badge>;
      default:
        return <Badge>{status}</Badge>;
    }
  };

  // Get icon for transaction type
  const getTransactionIcon = (type: string) => {
    switch (type) {
      case "DEPOSIT":
        return <ArrowDown className="h-4 w-4 text-green-500" />;
      case "WITHDRAWAL":
        return <ArrowUp className="h-4 w-4 text-amber-500" />;
      case "TRADE":
        return type === "BUY" ? (
          <ArrowDown className="h-4 w-4 text-green-500" />
        ) : (
          <ArrowUp className="h-4 w-4 text-red-500" />
        );
      default:
        return null;
    }
  };

  // Empty state
  if (!isLoading && transactions.length === 0) {
    return (
      <Card className={cn("w-full", className)}>
        <CardHeader>
          <CardTitle>{title}</CardTitle>
          <CardDescription>{description}</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col items-center justify-center py-8">
          <p className="text-center text-muted-foreground mb-4">
            No transactions yet. When you make transactions, they'll appear here in real-time.
          </p>
          {testMode && (
            <Button 
              variant="outline" 
              onClick={generateTestTransaction} 
              className="mt-2"
            >
              Generate test transaction
            </Button>
          )}
        </CardContent>
        <CardFooter className="flex justify-between">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setTestMode(!testMode)}
          >
            {testMode ? "Disable" : "Enable"} test mode
          </Button>
          <div className="flex items-center text-xs text-muted-foreground">
            {isConnected ? (
              <span className="flex items-center">
                <span className="h-2 w-2 rounded-full bg-green-500 mr-2"></span>
                Live
              </span>
            ) : (
              <Button 
                variant="ghost" 
                size="sm" 
                onClick={connect}
                className="h-7 text-xs"
              >
                <RefreshCcw className="h-3 w-3 mr-1" /> Reconnect
              </Button>
            )}
          </div>
        </CardFooter>
      </Card>
    );
  }

  // Error state
  if (error) {
    return (
      <Card className={cn("w-full", className)}>
        <CardHeader>
          <CardTitle>{title}</CardTitle>
          <CardDescription>{description}</CardDescription>
        </CardHeader>
        <CardContent>
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertTitle>Error</AlertTitle>
            <AlertDescription>
              Failed to load transactions: {error.message}
            </AlertDescription>
          </Alert>
        </CardContent>
        <CardFooter>
          <Button onClick={connect} variant="outline" size="sm">
            <RefreshCcw className="h-4 w-4 mr-2" /> Try again
          </Button>
        </CardFooter>
      </Card>
    );
  }

  return (
    <Card className={cn("w-full", className)}>
      <CardHeader>
        <div className="flex justify-between items-center">
          <div>
            <CardTitle>{title}</CardTitle>
            <CardDescription>{description}</CardDescription>
          </div>
          {isConnected ? (
            <Badge variant="outline" className="bg-green-50">
              <span className="h-2 w-2 rounded-full bg-green-500 mr-2"></span>
              Live
            </Badge>
          ) : (
            <Button variant="outline" size="sm" onClick={connect}>
              <RefreshCcw className="h-4 w-4 mr-2" /> Reconnect
            </Button>
          )}
        </div>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <div className="space-y-2">
            {Array.from({ length: 5 }).map((_, i) => (
              <Skeleton key={i} className="h-12 w-full" />
            ))}
          </div>
        ) : (
          <div className="rounded-md border">
            <Table>
              {!compact && (
                <TableHeader>
                  <TableRow>
                    <TableHead>Type</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead>Amount</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
              )}
              <TableBody>
                <AnimatePresence initial={false}>
                  {transactions.map((transaction) => (
                    <motion.tr
                      key={transaction.id}
                      initial={{ opacity: 0, backgroundColor: "rgba(34, 197, 94, 0.2)" }}
                      animate={{ 
                        opacity: 1, 
                        backgroundColor: transaction.highlighted 
                          ? "rgba(34, 197, 94, 0.1)" 
                          : "rgba(255, 255, 255, 0)" 
                      }}
                      exit={{ opacity: 0, height: 0 }}
                      transition={{ 
                        opacity: { duration: 0.3 },
                        backgroundColor: { duration: 1.5 }
                      }}
                      className={cn(
                        "border-b transition-colors",
                        transaction.isNew ? "font-medium" : ""
                      )}
                    >
                      <TableCell className="py-2">
                        <div className="flex items-center">
                          {getTransactionIcon(transaction.type)}
                          <span className="ml-2">{transaction.type}</span>
                        </div>
                      </TableCell>
                      <TableCell className="py-2">
                        {format(new Date(transaction.createdAt), "MMM d, HH:mm")}
                      </TableCell>
                      <TableCell className="py-2">
                        {formatAmount(transaction)}
                      </TableCell>
                      <TableCell className="py-2">
                        {getStatusBadge(transaction.status)}
                      </TableCell>
                    </motion.tr>
                  ))}
                </AnimatePresence>
              </TableBody>
            </Table>
          </div>
        )}
      </CardContent>
      <CardFooter className="flex justify-between">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setTestMode(!testMode)}
        >
          {testMode ? "Disable" : "Enable"} test mode
        </Button>
        {testMode && (
          <Button 
            variant="outline" 
            size="sm"
            onClick={generateTestTransaction}
          >
            Generate test transaction
          </Button>
        )}
      </CardFooter>
    </Card>
  );
} 