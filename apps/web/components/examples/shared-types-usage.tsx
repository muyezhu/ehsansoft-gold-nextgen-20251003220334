"use client";

import { useState, useEffect } from "react";
import { 
  User, 
  Order, 
  Transaction, 
  OrderStatus, 
  TransactionStatus, 
  PaginatedResponse 
} from "@melligold/typescript-config";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "../ui/card";
import { Badge } from "../ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "../ui/tabs";

// Example mock API response using our shared types
const fetchUserData = (): Promise<User> => {
  return new Promise((resolve) => {
    setTimeout(() => {
      resolve({
        id: "user-123",
        email: "user@example.com",
        firstName: "John",
        lastName: "Doe",
        status: "active",
        roles: ["user"],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        emailVerified: true,
        phoneVerified: false,
        twoFactorEnabled: false,
      });
    }, 500);
  });
};

const fetchOrders = (): Promise<PaginatedResponse<Order>> => {
  return new Promise((resolve) => {
    setTimeout(() => {
      resolve({
        items: [
          {
            id: "order-1",
            userId: "user-123",
            type: "buy",
            status: "completed",
            amount: 1.5,
            price: 2000,
            total: 3000,
            fee: 30,
            createdAt: new Date(Date.now() - 86400000).toISOString(),
            updatedAt: new Date(Date.now() - 86000000).toISOString(),
            completedAt: new Date(Date.now() - 85000000).toISOString(),
            currencyPair: "XAU/IRT",
          },
          {
            id: "order-2",
            userId: "user-123",
            type: "sell",
            status: "pending",
            amount: 0.5,
            price: 2050,
            total: 1025,
            fee: 10.25,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
            currencyPair: "XAU/IRT",
          },
        ],
        total: 2,
        page: 1,
        pageSize: 10,
        totalPages: 1,
      });
    }, 600);
  });
};

const fetchTransactions = (): Promise<PaginatedResponse<Transaction>> => {
  return new Promise((resolve) => {
    setTimeout(() => {
      resolve({
        items: [
          {
            id: "tx-1",
            userId: "user-123",
            type: "buy",
            status: "completed",
            amount: 1.5,
            fee: 30,
            direction: "outgoing",
            currency: "IRT",
            createdAt: new Date(Date.now() - 86400000).toISOString(),
            updatedAt: new Date(Date.now() - 86000000).toISOString(),
            completedAt: new Date(Date.now() - 85000000).toISOString(),
            orderId: "order-1",
            walletId: "wallet-irt",
            description: "Purchase of 1.5 XAU",
          },
          {
            id: "tx-2",
            userId: "user-123",
            type: "deposit",
            status: "completed",
            amount: 5000,
            fee: 0,
            direction: "incoming",
            currency: "IRT",
            createdAt: new Date(Date.now() - 186400000).toISOString(),
            updatedAt: new Date(Date.now() - 186000000).toISOString(),
            completedAt: new Date(Date.now() - 185000000).toISOString(),
            walletId: "wallet-irt",
            description: "Deposit via bank transfer",
          },
        ],
        total: 2,
        page: 1,
        pageSize: 10,
        totalPages: 1,
      });
    }, 700);
  });
};

/**
 * Example component demonstrating the use of shared types
 * 
 * This component fetches and displays user data, orders, and transactions
 * using the shared types defined in the @melligold/typescript-config package.
 */
export function SharedTypesExample() {
  const [user, setUser] = useState<User | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        // Fetch data using our shared types
        const userData = await fetchUserData();
        const ordersData = await fetchOrders();
        const transactionsData = await fetchTransactions();

        setUser(userData);
        setOrders(ordersData.items);
        setTransactions(transactionsData.items);
      } catch (error) {
        console.error("Error fetching data:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  // Helper to render order status badges with appropriate colors
  const renderOrderStatus = (status: OrderStatus) => {
    const variants: Record<OrderStatus, string> = {
      pending: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-300",
      processing: "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-300",
      completed: "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300",
      cancelled: "bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300",
      failed: "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300",
      rejected: "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300",
    };

    return (
      <Badge className={variants[status]}>
        {status.charAt(0).toUpperCase() + status.slice(1)}
      </Badge>
    );
  };

  // Helper to render transaction status badges
  const renderTransactionStatus = (status: TransactionStatus) => {
    const variants: Record<TransactionStatus, string> = {
      pending: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-300",
      processing: "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-300",
      completed: "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300",
      cancelled: "bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300",
      failed: "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300",
      rejected: "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300",
    };

    return (
      <Badge className={variants[status]}>
        {status.charAt(0).toUpperCase() + status.slice(1)}
      </Badge>
    );
  };

  if (loading) {
    return <div className="py-8 text-center">Loading...</div>;
  }

  return (
    <div className="space-y-8">
      {user && (
        <Card>
          <CardHeader>
            <CardTitle>User Profile</CardTitle>
            <CardDescription>
              Using the User type from shared types
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <h3 className="font-medium">Personal Information</h3>
                <dl className="mt-2 space-y-1">
                  <div className="flex justify-between">
                    <dt className="text-sm text-muted-foreground">Name</dt>
                    <dd className="text-sm font-medium">
                      {user.firstName} {user.lastName}
                    </dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-sm text-muted-foreground">Email</dt>
                    <dd className="text-sm font-medium">{user.email}</dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-sm text-muted-foreground">Status</dt>
                    <dd className="text-sm font-medium">
                      <Badge variant={user.status === "active" ? "success" : "destructive"}>
                        {user.status}
                      </Badge>
                    </dd>
                  </div>
                </dl>
              </div>
              <div>
                <h3 className="font-medium">Account Information</h3>
                <dl className="mt-2 space-y-1">
                  <div className="flex justify-between">
                    <dt className="text-sm text-muted-foreground">User ID</dt>
                    <dd className="text-sm font-medium">{user.id}</dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-sm text-muted-foreground">Roles</dt>
                    <dd className="text-sm font-medium">
                      {user.roles.join(", ")}
                    </dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-sm text-muted-foreground">Account Created</dt>
                    <dd className="text-sm font-medium">
                      {new Date(user.createdAt).toLocaleDateString()}
                    </dd>
                  </div>
                </dl>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      <Tabs defaultValue="orders">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="orders">Orders</TabsTrigger>
          <TabsTrigger value="transactions">Transactions</TabsTrigger>
        </TabsList>

        <TabsContent value="orders">
          <Card>
            <CardHeader>
              <CardTitle>Orders</CardTitle>
              <CardDescription>
                Using the Order type from shared types
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="text-left border-b">
                    <tr>
                      <th className="pb-2 font-medium">ID</th>
                      <th className="pb-2 font-medium">Type</th>
                      <th className="pb-2 font-medium">Status</th>
                      <th className="pb-2 font-medium">Amount</th>
                      <th className="pb-2 font-medium">Price</th>
                      <th className="pb-2 font-medium">Total</th>
                      <th className="pb-2 font-medium">Date</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {orders.map((order) => (
                      <tr key={order.id}>
                        <td className="py-2">{order.id}</td>
                        <td className="py-2">
                          <Badge variant={order.type === "buy" ? "default" : "secondary"}>
                            {order.type}
                          </Badge>
                        </td>
                        <td className="py-2">{renderOrderStatus(order.status)}</td>
                        <td className="py-2">{order.amount}</td>
                        <td className="py-2">{order.price.toLocaleString()}</td>
                        <td className="py-2">{order.total.toLocaleString()}</td>
                        <td className="py-2">
                          {new Date(order.createdAt).toLocaleDateString()}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
            <CardFooter>
              <p className="text-sm text-muted-foreground">
                Showing {orders.length} orders
              </p>
            </CardFooter>
          </Card>
        </TabsContent>

        <TabsContent value="transactions">
          <Card>
            <CardHeader>
              <CardTitle>Transactions</CardTitle>
              <CardDescription>
                Using the Transaction type from shared types
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="text-left border-b">
                    <tr>
                      <th className="pb-2 font-medium">ID</th>
                      <th className="pb-2 font-medium">Type</th>
                      <th className="pb-2 font-medium">Status</th>
                      <th className="pb-2 font-medium">Direction</th>
                      <th className="pb-2 font-medium">Amount</th>
                      <th className="pb-2 font-medium">Currency</th>
                      <th className="pb-2 font-medium">Date</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {transactions.map((tx) => (
                      <tr key={tx.id}>
                        <td className="py-2">{tx.id}</td>
                        <td className="py-2">{tx.type}</td>
                        <td className="py-2">{renderTransactionStatus(tx.status)}</td>
                        <td className="py-2">
                          <Badge variant={tx.direction === "incoming" ? "default" : "secondary"}>
                            {tx.direction}
                          </Badge>
                        </td>
                        <td className="py-2">{tx.amount.toLocaleString()}</td>
                        <td className="py-2">{tx.currency}</td>
                        <td className="py-2">
                          {new Date(tx.createdAt).toLocaleDateString()}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
            <CardFooter>
              <p className="text-sm text-muted-foreground">
                Showing {transactions.length} transactions
              </p>
            </CardFooter>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
} 