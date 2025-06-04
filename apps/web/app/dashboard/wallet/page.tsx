"use client";

import { useState, useEffect } from "react";
import { Card } from "../../../components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "../../../components/ui/tabs";
import { Button } from "../../../components/ui/button";
import { Input } from "../../../components/ui/input";
import { Label } from "../../../components/ui/label";
import { useWallet } from "../../../hooks/useWallet";
import { LoadingButton } from "../../../components/ui/loading-button";
import { Toaster, toast } from "sonner";

export default function WalletPage() {
  const { walletData, transactions, deposit, withdraw, buyGold, sellGold } = useWallet();
  const [depositAmount, setDepositAmount] = useState("");
  const [withdrawAmount, setWithdrawAmount] = useState("");
  const [buyAmount, setBuyAmount] = useState("");
  const [sellAmount, setSellAmount] = useState("");
  const [currentGoldPrice, setCurrentGoldPrice] = useState<number | null>(null);
  const [priceError, setPriceError] = useState<string | null>(null);

  useEffect(() => {
    async function fetchPrice() {
      try {
        const res = await fetch('/api/market/gold-price?period=day');
        if (!res.ok) throw new Error('Failed to fetch price');
        const data = await res.json();
        const last = data.data?.[data.data.length - 1];
        setCurrentGoldPrice(last?.price || null);
      } catch (e: any) {
        console.error('Failed to fetch gold price', e);
        setPriceError('خطا در دریافت قیمت طلا');
      }
    }
    fetchPrice();
  }, []);

  // Loading states
  const [isDepositing, setIsDepositing] = useState(false);
  const [isWithdrawing, setIsWithdrawing] = useState(false);
  const [isBuying, setIsBuying] = useState(false);
  const [isSelling, setIsSelling] = useState(false);

  const handleDeposit = async () => {
    const amount = parseFloat(depositAmount);
    if (isNaN(amount) || amount <= 0) {
      toast.error("لطفا مبلغ معتبر وارد کنید");
      return;
    }
    
    setIsDepositing(true);
    try {
      const result = await deposit(amount);
      if (result.success) {
        setDepositAmount("");
        toast.success("واریز با موفقیت انجام شد");
      } else {
        toast.error(result.error?.message || "خطا در انجام عملیات");
      }
    } catch (error) {
      toast.error("خطا در ارتباط با سرور");
    } finally {
      setIsDepositing(false);
    }
  };

  const handleWithdraw = async () => {
    const amount = parseFloat(withdrawAmount);
    if (isNaN(amount) || amount <= 0) {
      toast.error("لطفا مبلغ معتبر وارد کنید");
      return;
    }

    if (amount > walletData.irt_wallet.available_balance) {
      toast.error("موجودی کافی نیست");
      return;
    }
    
    setIsWithdrawing(true);
    try {
      const result = await withdraw(amount);
      if (result.success) {
        setWithdrawAmount("");
        toast.success("برداشت با موفقیت انجام شد");
      } else {
        toast.error(result.error?.message || "خطا در انجام عملیات");
      }
    } catch (error) {
      toast.error("خطا در ارتباط با سرور");
    } finally {
      setIsWithdrawing(false);
    }
  };

  const handleBuyGold = async () => {
    const amount = parseFloat(buyAmount);
    if (isNaN(amount) || amount <= 0) {
      toast.error("لطفا مقدار معتبر وارد کنید");
      return;
    }

    const price = currentGoldPrice ?? 0;
    const totalCost = amount * price;
    if (totalCost > walletData.irt_wallet.available_balance) {
      toast.error("موجودی کافی نیست");
      return;
    }
    
    setIsBuying(true);
    try {
      const result = await buyGold(amount, price);
      if (result.success) {
        setBuyAmount("");
        toast.success("خرید طلا با موفقیت انجام شد");
      } else {
        toast.error(result.error?.message || "خطا در انجام عملیات");
      }
    } catch (error) {
      toast.error("خطا در ارتباط با سرور");
    } finally {
      setIsBuying(false);
    }
  };

  const handleSellGold = async () => {
    const amount = parseFloat(sellAmount);
    if (isNaN(amount) || amount <= 0) {
      toast.error("لطفا مقدار معتبر وارد کنید");
      return;
    }

    if (amount > walletData.gold_wallet.balance_grams) {
      toast.error("موجودی طلای کافی نیست");
      return;
    }
    
    setIsSelling(true);
    try {
      const price = currentGoldPrice ?? 0;
      const result = await sellGold(amount, price);
      if (result.success) {
        setSellAmount("");
        toast.success("فروش طلا با موفقیت انجام شد");
      } else {
        toast.error(result.error?.message || "خطا در انجام عملیات");
      }
    } catch (error) {
      toast.error("خطا در ارتباط با سرور");
    } finally {
      setIsSelling(false);
    }
  };

  return (
    <div className="p-6 space-y-6">
      <Toaster position="top-center" expand={true} richColors />
      {priceError && (
        <div className="text-red-500 text-center">{priceError}</div>
      )}
      
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card className="p-6">
          <h3 className="text-lg font-semibold mb-4">کیف پول ریالی</h3>
          <div className="space-y-4">
            <div>
              <p className="text-sm text-gray-500">موجودی کل</p>
              <p className="text-2xl font-bold">{walletData.irt_wallet.balance.toLocaleString()} ریال</p>
            </div>
            <div>
              <p className="text-sm text-gray-500">موجودی قابل برداشت</p>
              <p className="text-xl font-semibold">{walletData.irt_wallet.available_balance.toLocaleString()} ریال</p>
            </div>
            <div>
              <p className="text-sm text-gray-500">در حال واریز</p>
              <p className="text-xl font-semibold">{walletData.irt_wallet.pending_deposits.toLocaleString()} ریال</p>
            </div>
          </div>
        </Card>

        <Card className="p-6">
          <h3 className="text-lg font-semibold mb-4">کیف پول طلا</h3>
          <div className="space-y-4">
            <div>
              <p className="text-sm text-gray-500">موجودی (گرم)</p>
              <p className="text-2xl font-bold">{walletData.gold_wallet.balance_grams.toFixed(3)} گرم</p>
            </div>
            <div>
              <p className="text-sm text-gray-500">موجودی (سوت)</p>
              <p className="text-xl font-semibold">{walletData.gold_wallet.balance_sout} سوت</p>
            </div>
            <div>
              <p className="text-sm text-gray-500">ارزش فعلی</p>
              <p className="text-xl font-semibold">{walletData.gold_wallet.current_value.toLocaleString()} ریال</p>
            </div>
          </div>
        </Card>
      </div>

      <Tabs defaultValue="deposit" className="w-full">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="deposit">واریز و برداشت ریالی</TabsTrigger>
          <TabsTrigger value="trade">خرید و فروش طلا</TabsTrigger>
        </TabsList>
        <TabsContent value="deposit" className="space-y-6">
          <Card className="p-6">
            <h4 className="text-lg font-semibold mb-4">واریز به کیف پول</h4>
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="deposit-amount">مبلغ واریز (ریال)</Label>
                <Input
                  id="deposit-amount"
                  type="number"
                  value={depositAmount}
                  onChange={(e) => setDepositAmount(e.target.value)}
                  placeholder="مبلغ را وارد کنید"
                  disabled={isDepositing}
                />
              </div>
              <LoadingButton
                onClick={handleDeposit}
                className="w-full"
                isLoading={isDepositing}
              >
                واریز به کیف پول
              </LoadingButton>
            </div>
          </Card>

          <Card className="p-6">
            <h4 className="text-lg font-semibold mb-4">برداشت از کیف پول</h4>
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="withdraw-amount">مبلغ برداشت (ریال)</Label>
                <Input
                  id="withdraw-amount"
                  type="number"
                  value={withdrawAmount}
                  onChange={(e) => setWithdrawAmount(e.target.value)}
                  placeholder="مبلغ را وارد کنید"
                  disabled={isWithdrawing}
                />
              </div>
              <LoadingButton
                onClick={handleWithdraw}
                className="w-full"
                isLoading={isWithdrawing}
              >
                برداشت از کیف پول
              </LoadingButton>
            </div>
          </Card>
        </TabsContent>

        <TabsContent value="trade" className="space-y-6">
          <Card className="p-6">
            <h4 className="text-lg font-semibold mb-4">خرید طلا</h4>
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="buy-amount">مقدار خرید (گرم)</Label>
                <Input
                  id="buy-amount"
                  type="number"
                  value={buyAmount}
                  onChange={(e) => setBuyAmount(e.target.value)}
                  placeholder="مقدار را وارد کنید"
                  disabled={isBuying}
                />
              </div>
              <div>
                <p className="text-sm text-gray-500">قیمت هر گرم</p>
                <p className="font-semibold">
                  {currentGoldPrice ? currentGoldPrice.toLocaleString() : '---'} ریال
                </p>
              </div>
              <div>
                <p className="text-sm text-gray-500">مبلغ کل</p>
                <p className="font-semibold">
                  {(parseFloat(buyAmount || "0") * (currentGoldPrice ?? 0)).toLocaleString()} ریال
                </p>
              </div>
              <LoadingButton
                onClick={handleBuyGold}
                className="w-full"
                isLoading={isBuying}
              >
                خرید طلا
              </LoadingButton>
            </div>
          </Card>

          <Card className="p-6">
            <h4 className="text-lg font-semibold mb-4">فروش طلا</h4>
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="sell-amount">مقدار فروش (گرم)</Label>
                <Input
                  id="sell-amount"
                  type="number"
                  value={sellAmount}
                  onChange={(e) => setSellAmount(e.target.value)}
                  placeholder="مقدار را وارد کنید"
                  disabled={isSelling}
                />
              </div>
              <div>
                <p className="text-sm text-gray-500">قیمت هر گرم</p>
                <p className="font-semibold">
                  {currentGoldPrice ? currentGoldPrice.toLocaleString() : '---'} ریال
                </p>
              </div>
              <div>
                <p className="text-sm text-gray-500">مبلغ کل</p>
                <p className="font-semibold">
                  {(parseFloat(sellAmount || "0") * (currentGoldPrice ?? 0)).toLocaleString()} ریال
                </p>
              </div>
              <LoadingButton
                onClick={handleSellGold}
                className="w-full"
                isLoading={isSelling}
              >
                فروش طلا
              </LoadingButton>
            </div>
          </Card>
        </TabsContent>
      </Tabs>

      <Card className="p-6">
        <h3 className="text-lg font-semibold mb-4">تاریخچه تراکنش‌ها</h3>
        <div className="space-y-4">
          {transactions.map((transaction) => (
            <div
              key={transaction.id}
              className="flex items-center justify-between p-4 border rounded-lg"
            >
              <div>
                <p className="font-semibold">
                  {transaction.type === "deposit"
                    ? "واریز"
                    : transaction.type === "withdraw"
                    ? "برداشت"
                    : transaction.type === "buy"
                    ? "خرید طلا"
                    : "فروش طلا"}
                </p>
                <p className="text-sm text-gray-500">{transaction.date}</p>
              </div>
              <div className="text-left">
                <p className="font-semibold">
                  {transaction.type === "buy" || transaction.type === "sell"
                    ? `${transaction.amount} گرم`
                    : `${transaction.amount.toLocaleString()} ریال`}
                </p>
                <p className="text-sm text-gray-500">
                  {transaction.status === "pending"
                    ? "در حال پردازش"
                    : transaction.status === "completed"
                    ? "تکمیل شده"
                    : "ناموفق"}
                </p>
              </div>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
} 