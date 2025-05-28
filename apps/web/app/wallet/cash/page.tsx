"use client";

import { useState, useEffect } from "react";
import { ArrowDown, ArrowUp, Copy, ExternalLink, Loader2 } from "lucide-react";
import { useSupabase } from "@/hooks/useSupabase";
import { formatNumber } from "@/lib/utils";
import { useRouter } from "next/navigation";

export default function CashWalletPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [wallet, setWallet] = useState({ balance: 0 });
  const [transactions, setTransactions] = useState([]);
  const [error, setError] = useState("");
  const { supabase } = useSupabase();
  
  // Fetch wallet data
  useEffect(() => {
    async function fetchWalletData() {
      try {
        setLoading(true);
        
        // Get user
        const { data: { user } } = await supabase.auth.getUser();
        
        if (!user) {
          setError("Please login to view your wallet");
          setLoading(false);
          return;
        }
        
        // Get wallet data
        const { data: walletData, error: walletError } = await supabase
          .from("wallets")
          .select("*")
          .eq("user_id", user.id)
          .single();
          
        if (walletError) {
          throw walletError;
        }
        
        // Get transactions
        const { data: txData, error: txError } = await supabase
          .from("transactions")
          .select("*")
          .eq("user_id", user.id)
          .eq("type", "cash")
          .order("created_at", { ascending: false });
          
        if (txError) {
          throw txError;
        }
        
        setWallet(walletData || { balance: 0 });
        setTransactions(txData || []);
      } catch (err) {
        console.error("Error fetching wallet data:", err);
        setError("Failed to load wallet data. Please try again later.");
      } finally {
        setLoading(false);
      }
    }
    
    fetchWalletData();
  }, [supabase]);
  
  function formatDate(dateString) {
    const date = new Date(dateString);
    return new Intl.DateTimeFormat("fa-IR", {
      year: "numeric",
      month: "long",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit"
    }).format(date);
  }
  
  // Handle deposit action
  const handleDeposit = () => {
    router.push("/funds/deposit");
  };
  
  // Handle withdraw action
  const handleWithdraw = () => {
    router.push("/funds/withdraw");
  };
  
  return (
    <div className="max-w-4xl mx-auto">
      <h1 className="text-2xl font-bold mb-6">کیف پول ریالی</h1>
      
      {error ? (
        <div className="p-4 mb-4 bg-red-50 text-red-600 rounded-lg">
          {error}
        </div>
      ) : loading ? (
        <div className="flex justify-center items-center h-64">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      ) : (
        <div className="space-y-6">
          {/* Cash Balance Card */}
          <div className="bg-white rounded-xl p-6 shadow-sm">
            <h2 className="text-lg font-medium mb-4">موجودی ریالی</h2>
            <div className="flex items-center justify-between">
              <div>
                <div className="text-3xl font-bold">{formatNumber(wallet.balance)} تومان</div>
              </div>
              <div className="flex space-x-3 space-x-reverse">
                <button 
                  onClick={handleDeposit}
                  className="inline-flex items-center px-4 py-2 bg-primary text-white rounded-lg text-sm font-medium"
                >
                  <ArrowUp className="h-4 w-4 ml-1.5" />
                  واریز به کیف پول
                </button>
                <button 
                  onClick={handleWithdraw}
                  className="inline-flex items-center px-4 py-2 bg-white border border-gray-300 text-gray-700 rounded-lg text-sm font-medium"
                >
                  <ArrowDown className="h-4 w-4 ml-1.5" />
                  برداشت وجه
                </button>
              </div>
            </div>
          </div>
          
          {/* Transactions */}
          <div className="bg-white rounded-xl p-6 shadow-sm">
            <h2 className="text-lg font-medium mb-4">تاریخچه تراکنش‌ها</h2>
            
            {transactions.length === 0 ? (
              <div className="text-center py-8 text-gray-500">
                هنوز هیچ تراکنشی انجام نشده است.
              </div>
            ) : (
              <div className="space-y-4">
                {transactions.map((tx) => (
                  <div 
                    key={tx.id} 
                    className="flex items-center justify-between p-4 border border-gray-100 rounded-lg"
                  >
                    <div>
                      <div className="flex items-center">
                        {tx.amount > 0 ? (
                          <ArrowUp className="h-4 w-4 text-green-500 ml-2" />
                        ) : (
                          <ArrowDown className="h-4 w-4 text-red-500 ml-2" />
                        )}
                        <span className="font-medium">
                          {tx.description || (tx.amount > 0 ? "افزایش موجودی" : "برداشت وجه")}
                        </span>
                      </div>
                      <div className="text-sm text-gray-500 mt-1">
                        {formatDate(tx.created_at)}
                      </div>
                    </div>
                    <div className={`font-bold ${tx.amount > 0 ? "text-green-600" : "text-red-600"}`}>
                      {tx.amount > 0 ? "+" : ""}{formatNumber(tx.amount)} تومان
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
} 