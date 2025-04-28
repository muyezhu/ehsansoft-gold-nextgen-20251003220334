import { useState } from "react";

interface WalletData {
  irt_wallet: {
    balance: number;
    available_balance: number;
    pending_deposits: number;
  };
  gold_wallet: {
    balance_grams: number;
    balance_sout: number;
    current_value: number;
  };
}

interface Transaction {
  id: string;
  type: "deposit" | "withdraw" | "buy" | "sell";
  amount: number;
  status: "pending" | "completed" | "failed";
  date: string;
  price?: number; // For gold transactions
}

interface WalletError {
  message: string;
}

interface WalletResponse {
  success: boolean;
  error?: WalletError;
}

export function useWallet() {
  const [walletData, setWalletData] = useState<WalletData>({
    irt_wallet: {
      balance: 12500000,
      available_balance: 12000000,
      pending_deposits: 500000,
    },
    gold_wallet: {
      balance_grams: 2.545,
      balance_sout: 2545,
      current_value: 8500000,
    },
  });

  const [transactions, setTransactions] = useState<Transaction[]>([
    {
      id: "1",
      type: "deposit",
      amount: 5000000,
      status: "completed",
      date: "1402/08/15",
    },
    {
      id: "2",
      type: "withdraw",
      amount: 2000000,
      status: "completed",
      date: "1402/08/14",
    },
    {
      id: "3",
      type: "buy",
      amount: 0.5,
      price: 2500000,
      status: "completed",
      date: "1402/08/15",
    },
    {
      id: "4",
      type: "sell",
      amount: 0.25,
      price: 1200000,
      status: "completed",
      date: "1402/08/14",
    },
  ]);

  const deposit = async (amount: number): Promise<WalletResponse> => {
    try {
      // TODO: Implement API call
      setWalletData((prev) => ({
        ...prev,
        irt_wallet: {
          ...prev.irt_wallet,
          balance: prev.irt_wallet.balance + amount,
          pending_deposits: prev.irt_wallet.pending_deposits + amount,
        },
      }));

      setTransactions((prev) => [
        {
          id: String(Date.now()),
          type: "deposit",
          amount,
          status: "pending",
          date: new Date().toLocaleDateString("fa-IR"),
        },
        ...prev,
      ]);

      return { success: true };
    } catch (error) {
      return { 
        success: false, 
        error: { 
          message: error instanceof Error ? error.message : "خطا در انجام عملیات" 
        } 
      };
    }
  };

  const withdraw = async (amount: number): Promise<WalletResponse> => {
    try {
      if (amount > walletData.irt_wallet.available_balance) {
        throw new Error("موجودی کافی نیست");
      }

      // TODO: Implement API call
      setWalletData((prev) => ({
        ...prev,
        irt_wallet: {
          ...prev.irt_wallet,
          balance: prev.irt_wallet.balance - amount,
          available_balance: prev.irt_wallet.available_balance - amount,
        },
      }));

      setTransactions((prev) => [
        {
          id: String(Date.now()),
          type: "withdraw",
          amount,
          status: "completed",
          date: new Date().toLocaleDateString("fa-IR"),
        },
        ...prev,
      ]);

      return { success: true };
    } catch (error) {
      return { 
        success: false, 
        error: { 
          message: error instanceof Error ? error.message : "خطا در انجام عملیات" 
        } 
      };
    }
  };

  const buyGold = async (amount: number, price: number): Promise<WalletResponse> => {
    try {
      const totalCost = amount * price;
      if (totalCost > walletData.irt_wallet.available_balance) {
        throw new Error("موجودی کافی نیست");
      }

      // TODO: Implement API call
      setWalletData((prev) => ({
        ...prev,
        irt_wallet: {
          ...prev.irt_wallet,
          balance: prev.irt_wallet.balance - totalCost,
          available_balance: prev.irt_wallet.available_balance - totalCost,
        },
        gold_wallet: {
          ...prev.gold_wallet,
          balance_grams: prev.gold_wallet.balance_grams + amount,
          balance_sout: prev.gold_wallet.balance_sout + amount * 1000,
          current_value: prev.gold_wallet.current_value + totalCost,
        },
      }));

      setTransactions((prev) => [
        {
          id: String(Date.now()),
          type: "buy",
          amount,
          price,
          status: "completed",
          date: new Date().toLocaleDateString("fa-IR"),
        },
        ...prev,
      ]);

      return { success: true };
    } catch (error) {
      return { 
        success: false, 
        error: { 
          message: error instanceof Error ? error.message : "خطا در انجام عملیات" 
        } 
      };
    }
  };

  const sellGold = async (amount: number, price: number): Promise<WalletResponse> => {
    try {
      if (amount > walletData.gold_wallet.balance_grams) {
        throw new Error("موجودی طلای کافی نیست");
      }

      const totalValue = amount * price;

      // TODO: Implement API call
      setWalletData((prev) => ({
        ...prev,
        irt_wallet: {
          ...prev.irt_wallet,
          balance: prev.irt_wallet.balance + totalValue,
          available_balance: prev.irt_wallet.available_balance + totalValue,
        },
        gold_wallet: {
          ...prev.gold_wallet,
          balance_grams: prev.gold_wallet.balance_grams - amount,
          balance_sout: prev.gold_wallet.balance_sout - amount * 1000,
          current_value: prev.gold_wallet.current_value - totalValue,
        },
      }));

      setTransactions((prev) => [
        {
          id: String(Date.now()),
          type: "sell",
          amount,
          price,
          status: "completed",
          date: new Date().toLocaleDateString("fa-IR"),
        },
        ...prev,
      ]);

      return { success: true };
    } catch (error) {
      return { 
        success: false, 
        error: { 
          message: error instanceof Error ? error.message : "خطا در انجام عملیات" 
        } 
      };
    }
  };

  return {
    walletData,
    transactions,
    deposit,
    withdraw,
    buyGold,
    sellGold,
  };
} 