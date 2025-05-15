"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import Navbar from "../../../components/Navbar";
import Sidebar from "../../../components/Sidebar";
import { useSupabase, Transaction } from "../../../hooks/useSupabase";
import {
  ArrowUpIcon,
  ArrowDownIcon,
  CreditCardIcon,
  PlusIcon,
  ArrowPathIcon
} from "@heroicons/react/24/outline";

export default function IrtWalletPage() {
  const { getWallet, getTransactions } = useSupabase();
  const [wallet, setWallet] = useState<{ cash_balance: number } | null>(null);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAllTransactions, setShowAllTransactions] = useState(false);

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        // Get the wallet information
        const walletData = await getWallet();
        if (walletData) {
          setWallet(walletData);
        }

        // Get transactions (mock data will be returned by the hook)
        const transactionsData = await getTransactions({
          type: "deposit,withdraw",
          limit: 50
        });
        
        if (transactionsData) {
          setTransactions(transactionsData);
        }
      } catch (error) {
        console.error("Error fetching wallet data:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [getWallet, getTransactions]);

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("fa-IR", {
      style: "currency",
      currency: "IRR",
      maximumFractionDigits: 0,
    }).format(amount);
  };

  const formatDate = (dateString: string) => {
    if (!dateString) return "-";
    
    const date = new Date(dateString);
    return new Intl.DateTimeFormat("fa-IR", {
      year: "numeric",
      month: "long",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit"
    }).format(date);
  };

  const getTransactionIcon = (type: string) => {
    switch (type) {
      case "deposit":
        return <ArrowDownIcon className="h-5 w-5 text-green-500" />;
      case "withdraw":
        return <ArrowUpIcon className="h-5 w-5 text-red-500" />;
      case "transfer":
        return <ArrowPathIcon className="h-5 w-5 text-blue-500" />;
      default:
        return <CreditCardIcon className="h-5 w-5 text-gray-500" />;
    }
  };

  const getTransactionTypeLabel = (type: string) => {
    switch (type) {
      case "deposit":
        return "Deposit";
      case "withdraw":
        return "Withdrawal";
      case "transfer":
        return "Transfer";
      case "buy":
        return "Gold Purchase";
      case "sell":
        return "Gold Sale";
      default:
        return type.charAt(0).toUpperCase() + type.slice(1).replace('_', ' ');
    }
  };

  const displayedTransactions = showAllTransactions 
    ? transactions 
    : transactions.slice(0, 5);

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />
      <div className="flex">
        <Sidebar />
        <main className="flex-1 p-6">
          <div className="max-w-7xl mx-auto">
            <h1 className="text-2xl font-semibold text-gray-900 mb-6">IRT Wallet</h1>

            {loading ? (
              <div className="flex items-center justify-center h-64">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-gray-900"></div>
              </div>
            ) : (
              <>
                {/* Wallet Overview */}
                <div className="bg-white shadow rounded-lg p-6 mb-6">
                  <div className="flex flex-col md:flex-row md:items-center md:justify-between">
                    <div>
                      <h2 className="text-lg font-medium text-gray-700">Your Balance</h2>
                      <p className="text-3xl font-bold text-gray-900 mt-1">
                        {formatCurrency(wallet?.cash_balance || 0)}
                      </p>
                    </div>
                    <div className="mt-4 md:mt-0 flex flex-col sm:flex-row gap-2">
                      <Link 
                        href="/funds/deposit" 
                        className="inline-flex items-center justify-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
                      >
                        <PlusIcon className="h-5 w-5 mr-2" />
                        Increase Balance
                      </Link>
                      <Link 
                        href="/funds/withdraw" 
                        className="inline-flex items-center justify-center px-4 py-2 border border-gray-300 text-sm font-medium rounded-md shadow-sm text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
                      >
                        <ArrowUpIcon className="h-5 w-5 mr-2" />
                        Withdraw Funds
                      </Link>
                    </div>
                  </div>
                </div>

                {/* Pending Transactions */}
                {transactions.filter(tx => tx.status === 'pending').length > 0 && (
                  <div className="bg-amber-50 shadow border border-amber-200 rounded-lg overflow-hidden mb-6">
                    <div className="px-6 py-5 border-b border-amber-200 flex items-center justify-between">
                      <h2 className="text-lg font-medium text-gray-900">تراکنش‌های در انتظار تایید</h2>
                      <div className="px-2 py-1 bg-amber-100 text-amber-800 text-xs font-medium rounded-md">
                        {transactions.filter(tx => tx.status === 'pending').length} تراکنش
                      </div>
                    </div>

                    <div className="overflow-x-auto">
                      <table className="min-w-full divide-y divide-amber-200">
                        <thead className="bg-amber-50">
                          <tr>
                            <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                              نوع
                            </th>
                            <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                              مبلغ
                            </th>
                            <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                              تاریخ
                            </th>
                            <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                              توضیحات
                            </th>
                          </tr>
                        </thead>
                        <tbody className="bg-white divide-y divide-amber-200">
                          {transactions.filter(tx => tx.status === 'pending').map((transaction) => (
                            <tr key={transaction.id} className="hover:bg-amber-50">
                              <td className="px-6 py-4 whitespace-nowrap">
                                <div className="flex items-center">
                                  <div className="flex-shrink-0">
                                    {getTransactionIcon(transaction.type)}
                                  </div>
                                  <div className="ml-4">
                                    <div className="text-sm font-medium text-gray-900">
                                      {getTransactionTypeLabel(transaction.type)}
                                    </div>
                                  </div>
                                </div>
                              </td>
                              <td className="px-6 py-4 whitespace-nowrap">
                                <div className={`text-sm font-medium ${
                                  transaction.type === "deposit" 
                                    ? "text-green-600" 
                                    : transaction.type === "withdraw" 
                                      ? "text-red-600" 
                                      : "text-gray-900"
                                }`}>
                                  {transaction.type === "deposit" ? "+" : transaction.type === "withdraw" ? "-" : ""}
                                  {formatCurrency(transaction.amount)}
                                </div>
                              </td>
                              <td className="px-6 py-4 whitespace-nowrap">
                                <div className="text-sm text-gray-500">
                                  {formatDate(transaction.created_at)}
                                </div>
                              </td>
                              <td className="px-6 py-4 whitespace-nowrap">
                                <div className="text-sm text-gray-500">
                                  {transaction.description || "-"}
                                </div>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                    
                    <div className="bg-amber-50 px-6 py-4 text-sm text-amber-800">
                      <p>تراکنش‌های در انتظار تایید، پس از تایید سیستم به موجودی شما اضافه می‌شوند.</p>
                      <p>این فرایند ممکن است تا ۲۴ ساعت زمان ببرد.</p>
                    </div>
                  </div>
                )}

                {/* Transaction History */}
                <div className="bg-white shadow rounded-lg overflow-hidden">
                  <div className="px-6 py-5 border-b border-gray-200">
                    <div className="flex items-center justify-between">
                      <h2 className="text-lg font-medium text-gray-900">Recent Transactions</h2>
                      <Link 
                        href="/funds/history" 
                        className="text-sm font-medium text-blue-600 hover:text-blue-500"
                      >
                        View All
                      </Link>
                    </div>
                  </div>

                  {transactions.length === 0 ? (
                    <div className="p-6 text-center">
                      <p className="text-gray-500">No transactions found</p>
                    </div>
                  ) : (
                    <>
                      <div className="overflow-x-auto">
                        <table className="min-w-full divide-y divide-gray-200">
                          <thead className="bg-gray-50">
                            <tr>
                              <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                Type
                              </th>
                              <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                Amount
                              </th>
                              <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                Date
                              </th>
                              <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                Description
                              </th>
                            </tr>
                          </thead>
                          <tbody className="bg-white divide-y divide-gray-200">
                            {displayedTransactions.map((transaction) => (
                              <tr key={transaction.id} className="hover:bg-gray-50">
                                <td className="px-6 py-4 whitespace-nowrap">
                                  <div className="flex items-center">
                                    <div className="flex-shrink-0">
                                      {getTransactionIcon(transaction.type)}
                                    </div>
                                    <div className="ml-4">
                                      <div className="text-sm font-medium text-gray-900">
                                        {getTransactionTypeLabel(transaction.type)}
                                      </div>
                                    </div>
                                  </div>
                                </td>
                                <td className="px-6 py-4 whitespace-nowrap">
                                  <div className={`text-sm font-medium ${
                                    transaction.type === "deposit" 
                                      ? "text-green-600" 
                                      : transaction.type === "withdraw" 
                                        ? "text-red-600" 
                                        : "text-gray-900"
                                  }`}>
                                    {transaction.type === "deposit" ? "+" : transaction.type === "withdraw" ? "-" : ""}
                                    {formatCurrency(transaction.amount)}
                                  </div>
                                </td>
                                <td className="px-6 py-4 whitespace-nowrap">
                                  <div className="text-sm text-gray-500">
                                    {formatDate(transaction.created_at)}
                                  </div>
                                </td>
                                <td className="px-6 py-4 whitespace-nowrap">
                                  <div className="text-sm text-gray-500">
                                    {transaction.description || "-"}
                                  </div>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                      
                      {transactions.length > 5 && (
                        <div className="bg-gray-50 px-6 py-3 text-center">
                          <button
                            onClick={() => setShowAllTransactions(!showAllTransactions)}
                            className="text-sm font-medium text-blue-600 hover:text-blue-500"
                          >
                            {showAllTransactions ? "Show Less" : "Show More"}
                          </button>
                        </div>
                      )}
                    </>
                  )}
                </div>
              </>
            )}
          </div>
        </main>
      </div>
    </div>
  );
} 