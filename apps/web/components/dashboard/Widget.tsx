"use client";

import React, { useState, useEffect, useCallback } from 'react'; // Added useCallback
import { WidgetConfig, useDashboard } from '@/lib/dashboard/dashboard-context';
import { Settings as SettingsIcon, X as XIcon, ChevronDown as ChevronDownIcon, ChevronUp as ChevronUpIcon, LineChart as LineChartIcon, BarChart as BarChartIcon, Loader2 } from 'lucide-react'; // Added Loader2
import { WidgetConfigModal } from './WidgetConfigModal';
// Card is not used directly here, but likely by specific widget contents
import { Button } from '@/components/ui/button';
import { useApiClient, type WalletsApiResponse, type WalletItem, type Transaction } from '@/hooks/useApiClient'; // Updated imports

interface WidgetProps {
  widget: WidgetConfig;
  isEditing: boolean;
  onRemove: () => void;
}

export function Widget({ widget, isEditing, onRemove }: WidgetProps) {
  const { updateWidgetSettings } = useDashboard();
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [isConfigModalOpen, setIsConfigModalOpen] = useState(false);

  // Render specific widget content based on type
  const renderWidgetContent = () => {
    if (isCollapsed) return null;

    switch (widget.type) {
      case 'goldChart':
        return <ChartWidget widget={widget} />;
      case 'irtWallet':
        return <IrtWalletWidget widget={widget} />;
      case 'goldWallet':
        return <GoldWalletWidget widget={widget} />;
      case 'portfolioChart':
        return <PortfolioChartWidget widget={widget} />;
      case 'notifications':
        return <NotificationsWidget widget={widget} />;
      case 'recentTransactions':
        return <RecentTransactionsWidget widget={widget} />;
      case 'quickActions':
        return <QuickActionsWidget widget={widget} />;
      case 'activeOrders':
        return <ActiveOrdersWidget widget={widget} />;
      case 'rewards':
        return <RewardsWidget widget={widget} />;
      case 'walletSummary':
        return <WalletSummaryWidget widget={widget} />;
      default:
        return (
          <div className="flex items-center justify-center h-full">
            <p className="text-muted-foreground">ویجت ناشناخته: {widget.type}</p>
          </div>
        );
    }
  };

  const handleSettingsUpdate = (id: string, updatedSettings: Record<string, any>) => {
    // If title was updated, update it
    if (updatedSettings.title && updatedSettings.title !== widget.title) {
      updateWidgetSettings(id, { title: updatedSettings.title });
      delete updatedSettings.title;
    }
    
    // Update other settings
    if (Object.keys(updatedSettings).length > 0) {
      updateWidgetSettings(id, updatedSettings);
    }
  };

  return (
    <div className="h-full flex flex-col">
      {/* Widget header */}
      <div className="p-3 bg-muted flex items-center justify-between">
        <div className="flex items-center">
          <h3 className="font-medium text-sm">{widget.title}</h3>
        </div>
        <div className="flex items-center space-x-1">
          <button
            onClick={() => setIsCollapsed(!isCollapsed)}
            className="p-1 text-muted-foreground hover:text-foreground rounded"
          >
            {isCollapsed ? (
              <ChevronDownIcon className="w-4 h-4" />
            ) : (
              <ChevronUpIcon className="w-4 h-4" />
            )}
          </button>
          {isEditing && (
            <>
              <button
                onClick={() => setIsConfigModalOpen(true)}
                className="p-1 text-muted-foreground hover:text-foreground rounded widget-settings-button"
              >
                <SettingsIcon className="w-4 h-4" />
              </button>
              <button
                onClick={onRemove}
                className="p-1 text-muted-foreground hover:text-destructive rounded"
              >
                <XIcon className="w-4 h-4" />
              </button>
            </>
          )}
        </div>
      </div>

      {/* Widget content */}
      <div className="flex-1 p-3 overflow-auto">
        {renderWidgetContent()}
      </div>

      {/* Configuration modal */}
      <WidgetConfigModal
        widget={widget}
        open={isConfigModalOpen}
        onClose={() => setIsConfigModalOpen(false)}
        onSave={handleSettingsUpdate}
      />
    </div>
  );
}

// Dynamic Wallet Widgets with real data fetching
function WalletSummaryWidget({ widget }: { widget: WidgetConfig }) {
  const { getWallet, isAuthenticated, isLoadingSession, buyGold, sellGold } = useApiClient(); // Added buyGold, sellGold
  const { toast } = useToast(); // For user feedback

  const [walletsInfo, setWalletsInfo] = useState<WalletsApiResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // State for Buy Gold Modal
  const [isBuyGoldModalOpen, setIsBuyGoldModalOpen] = useState(false);
  const [buyGoldAmount, setBuyGoldAmount] = useState('');
  const [buyGoldPrice, setBuyGoldPrice] = useState(widget.settings?.goldPricePerGram?.toString() || '3500000'); // Default or from settings
  const [isSubmittingBuyGold, setIsSubmittingBuyGold] = useState(false);

  // State for Sell Gold Modal
  const [isSellGoldModalOpen, setIsSellGoldModalOpen] = useState(false);
  const [sellGoldAmount, setSellGoldAmount] = useState('');
  const [sellGoldPrice, setSellGoldPrice] = useState(widget.settings?.goldPricePerGram?.toString() || '3500000');
  const [isSubmittingSellGold, setIsSubmittingSellGold] = useState(false);

  const fetchWalletData = useCallback(async () => {
    if (!isAuthenticated) return;
    setIsLoading(true);
    setError(null);
    try {
      const data = await getWallet(); // Expects WalletsApiResponse
      if (data && data.wallets) {
        setWalletsInfo(data);
      } else {
        setError("اطلاعات کیف پول دریافت نشد یا ساختار آن نامعتبر است.");
        setWalletsInfo(null);
      }
    } catch (err: any) {
      setError(err.message || "خطا در بارگذاری اطلاعات کیف پول.");
      setWalletsInfo(null);
    } finally {
      setIsLoading(false);
    }
  }, [getWallet, isAuthenticated]);

  useEffect(() => {
    if (isAuthenticated) {
      fetchWalletData();
    } else if (!isLoadingSession) {
        setIsLoading(false);
        setWalletsInfo(null);
    }
  }, [isAuthenticated, isLoadingSession, fetchWalletData]);

  if (isLoading || isLoadingSession) {
    return <div className="animate-pulse space-y-4 p-3">
      <div className="bg-muted rounded-lg p-3"><div className="h-4 bg-muted-foreground/25 rounded w-1/4 mb-2"></div><div className="h-6 bg-muted-foreground/25 rounded w-1/2 mb-1"></div><div className="h-4 bg-muted-foreground/25 rounded w-3/4"></div></div>
      <div className="bg-muted rounded-lg p-3"><div className="h-4 bg-muted-foreground/25 rounded w-1/4 mb-2"></div><div className="h-6 bg-muted-foreground/25 rounded w-1/2"></div></div>
    </div>;
  }

  if (error) return <div className="text-destructive p-3">خطا: {error}</div>;
  if (!isAuthenticated && !walletsInfo) return <div className="text-muted-foreground p-3 text-center">برای مشاهده اطلاعات وارد شوید.</div>;
  if (!walletsInfo) return <div className="text-muted-foreground p-3 text-center">اطلاعات کیف پول در دسترس نیست.</div>;

  const irtWallet = walletsInfo.wallets.find(w => w.currency === 'IRT');
  const xauWallet = walletsInfo.wallets.find(w => w.currency === 'XAU');
  const goldPricePerGram = widget.settings?.goldPricePerGram || 3500000; // Fallback mock price
  const goldValueInIrt = (xauWallet?.balance || 0) * goldPricePerGram;

  return (
    <div className="space-y-4 p-3">
      <div className="bg-muted p-3 rounded-lg">
        <div className="text-sm text-muted-foreground">موجودی طلا</div>
        <div className="text-2xl font-bold">{(xauWallet?.balance || 0).toFixed(4)} گرم</div>
        <div className="text-sm text-green-500">معادل {goldValueInIrt.toLocaleString('fa-IR')} تومان</div>
      </div>
      <div className="bg-muted p-3 rounded-lg">
        <div className="text-sm text-muted-foreground">موجودی نقدی (تومان)</div>
        <div className="text-2xl font-bold">{(irtWallet?.balance || 0).toLocaleString('fa-IR')}</div>
      </div>
       {/* Optionally display total USD balance if meaningful to user */}
       {/* <div className="text-sm text-muted-foreground text-center pt-2">ارزش کل دارایی (USD): ${walletsInfo.total_balance_usd.toFixed(2)}</div> */}
    </div>
  );
}

// Ensure these imports are at the top of the file if not already present
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter, DialogClose } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/components/ui/use-toast';

function IrtWalletWidget({ widget }: { widget: WidgetConfig }) {
  const { getWallet, isAuthenticated, isLoadingSession, depositCash, withdrawCash, submitKycDocuments /* Added submitKycDocuments just to ensure useApiClient is fully imported, not used here */ } = useApiClient();
  const { toast } = useToast();

  const [irtWallet, setIrtWallet] = useState<WalletItem | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [isDepositModalOpen, setIsDepositModalOpen] = useState(false);
  const [depositAmount, setDepositAmount] = useState('');
  const [depositDescription, setDepositDescription] = useState('');
  const [isSubmittingDeposit, setIsSubmittingDeposit] = useState(false);

  const [isWithdrawModalOpen, setIsWithdrawModalOpen] = useState(false);
  const [withdrawAmount, setWithdrawAmount] = useState('');
  const [withdrawBankAccountId, setWithdrawBankAccountId] = useState('');
  const [withdrawMfaCode, setWithdrawMfaCode] = useState('');
  const [withdrawDescription, setWithdrawDescription] = useState('');
  const [isSubmittingWithdraw, setIsSubmittingWithdraw] = useState(false);

  const fetchIrtWallet = useCallback(async () => {
    if (!isAuthenticated) return;
    setIsLoading(true);
    setError(null);
    try {
      const data = await getWallet();
      if (data && data.wallets) {
        const foundWallet = data.wallets.find(w => w.currency === 'IRT');
        setIrtWallet(foundWallet || null);
        if (!foundWallet && !error) setError("کیف پول ریالی یافت نشد."); // Set error only if not already set by another issue
      } else if (!error) { // Set error only if not already set
        setError("اطلاعات کیف پول دریافت نشد.");
        setIrtWallet(null);
      }
    } catch (e: any) {
      if (!error) setError(e.message || "خطا در دریافت اطلاعات کیف پول ریالی.");
      setIrtWallet(null);
    } finally {
      setIsLoading(false);
    }
  }, [getWallet, isAuthenticated, error]); // Added error to dependency to avoid re-setting

  useEffect(() => {
    if(isAuthenticated) {
      fetchIrtWallet();
    } else if (!isLoadingSession) {
      setIsLoading(false);
      setIrtWallet(null);
    }
  }, [isAuthenticated, isLoadingSession, fetchIrtWallet]);

  const handleDepositSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!depositCash) return;
    setIsSubmittingDeposit(true);
    const amountNumber = parseFloat(depositAmount);
    if (isNaN(amountNumber) || amountNumber <= 0) {
      toast({ title: "خطا", description: "لطفا مبلغ معتبری وارد کنید.", variant: "destructive" });
      setIsSubmittingDeposit(false);
      return;
    }
    try {
      const result = await depositCash(amountNumber, depositDescription || undefined);
      if (result && result.payment_url) {
        toast({ title: "در حال انتقال", description: "درحال انتقال به درگاه پرداخت..." });
        window.location.href = result.payment_url;
      } else {
        toast({ title: "خطا", description: result?.message || "ایجاد درخواست واریز با مشکل مواجه شد.", variant: "destructive" });
        setIsSubmittingDeposit(false);
      }
    } catch (err: any) {
      toast({ title: "خطای سیستمی", description: err.message || "مشکلی در سیستم رخ داده است.", variant: "destructive" });
      setIsSubmittingDeposit(false);
    }
  };

  const handleWithdrawSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!withdrawCash) return;
    setIsSubmittingWithdraw(true);
    const amountNumber = parseFloat(withdrawAmount);
    const bankAccountIdNumber = parseInt(withdrawBankAccountId, 10);

    if (isNaN(amountNumber) || amountNumber <= 0) {
      toast({ title: "خطا", description: "لطفا مبلغ معتبری وارد کنید.", variant: "destructive" });
      setIsSubmittingWithdraw(false); return;
    }
    if (isNaN(bankAccountIdNumber) || bankAccountIdNumber <= 0) {
      toast({ title: "خطا", description: "شناسه حساب بانکی معتبر نیست.", variant: "destructive" });
      setIsSubmittingWithdraw(false); return;
    }
    if (!withdrawMfaCode || withdrawMfaCode.length !== 6) {
      toast({ title: "خطا", description: "کد تایید دو عاملی باید ۶ رقم باشد.", variant: "destructive" });
      setIsSubmittingWithdraw(false); return;
    }
    const bankDetails: import('@/hooks/useApiClient').WithdrawalBankDetails = { bank_account_id: bankAccountIdNumber };
    try {
      const result = await withdrawCash(amountNumber, bankDetails, withdrawMfaCode, withdrawDescription || undefined);
      if (result && result.transaction_id) {
        toast({ title: "موفق", description: `درخواست برداشت شما (ID: ${result.transaction_id}) ثبت شد و در حال پردازش است.` });
        setIsWithdrawModalOpen(false);
        fetchIrtWallet(); // Refresh balance
      } else {
        toast({ title: "خطا", description: result?.message || "ثبت درخواست برداشت با مشکل مواجه شد.", variant: "destructive" });
      }
    } catch (err: any) {
      toast({ title: "خطای سیستمی", description: err.message || "مشکلی در سیستم رخ داده است.", variant: "destructive" });
    } finally {
      setIsSubmittingWithdraw(false);
    }
  };

  if (isLoading || isLoadingSession) {
    return <div className="animate-pulse space-y-2 p-3"><div className="h-6 bg-muted-foreground/25 rounded w-1/2"></div><div className="h-8 bg-muted-foreground/25 rounded w-3/4"></div></div>;
  }
  if (error && !irtWallet) return <div className="text-destructive p-3">{error}</div>;
  if (!isAuthenticated && !irtWallet) return <div className="text-muted-foreground p-3 text-center">برای مشاهده اطلاعات وارد شوید.</div>;
  if (!irtWallet) return <div className="text-muted-foreground p-3 text-center">کیف پول ریالی یافت نشد.</div>;

  return (
    <>
      <div className="space-y-2 p-3">
        <div className="text-sm text-muted-foreground">موجودی حساب ریالی</div>
        <div className="text-2xl font-bold">{(irtWallet.balance || 0).toLocaleString('fa-IR')} تومان</div>
        <div className="pt-3 flex space-x-2 rtl:space-x-reverse">
          <Button size="sm" variant="default" className="flex-1" onClick={() => setIsDepositModalOpen(true)}>افزایش موجودی</Button>
          <Button size="sm" variant="outline" className="flex-1" onClick={() => setIsWithdrawModalOpen(true)}>برداشت</Button>
        </div>
      </div>

      {/* Deposit Modal */}
      <Dialog open={isDepositModalOpen} onOpenChange={(isOpen) => { setIsDepositModalOpen(isOpen); if (!isOpen) { setDepositAmount(''); setDepositDescription(''); setIsSubmittingDeposit(false); }}}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader><DialogTitle>افزایش موجودی ریالی</DialogTitle><DialogDescription>مبلغ مورد نظر برای واریز به کیف پول خود را وارد کنید. شما به درگاه پرداخت هدایت خواهید شد.</DialogDescription></DialogHeader>
          <form onSubmit={handleDepositSubmit}>
            <div className="grid gap-4 py-4">
              <div className="grid grid-cols-4 items-center gap-4"><Label htmlFor="deposit-amount" className="text-right col-span-1 rtl:text-left">مبلغ (تومان)</Label><Input id="deposit-amount" type="number" value={depositAmount} onChange={(e) => setDepositAmount(e.target.value)} className="col-span-3" disabled={isSubmittingDeposit} required /></div>
              <div className="grid grid-cols-4 items-center gap-4"><Label htmlFor="deposit-description" className="text-right col-span-1 rtl:text-left">توضیحات (اختیاری)</Label><Input id="deposit-description" value={depositDescription} onChange={(e) => setDepositDescription(e.target.value)} className="col-span-3" disabled={isSubmittingDeposit} placeholder="مثلا: واریز برای خرید آتی" /></div>
            </div>
            <DialogFooter><DialogClose asChild><Button type="button" variant="outline" disabled={isSubmittingDeposit}>انصراف</Button></DialogClose><Button type="submit" disabled={isSubmittingDeposit}>{isSubmittingDeposit && <Loader2 className="ml-2 h-4 w-4 animate-spin" />}پرداخت</Button></DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Withdraw Modal */}
      <Dialog open={isWithdrawModalOpen} onOpenChange={(isOpen) => { setIsWithdrawModalOpen(isOpen); if (!isOpen) { setWithdrawAmount(''); setWithdrawBankAccountId(''); setWithdrawMfaCode(''); setWithdrawDescription(''); setIsSubmittingWithdraw(false); }}}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader><DialogTitle>برداشت وجه ریالی</DialogTitle><DialogDescription>مبلغ مورد نظر و اطلاعات حساب برای برداشت را وارد کنید. کارمزد برداشت اعمال خواهد شد.</DialogDescription></DialogHeader>
          <form onSubmit={handleWithdrawSubmit}>
            <div className="grid gap-4 py-4">
              <div className="grid grid-cols-4 items-center gap-4"><Label htmlFor="withdraw-amount" className="text-right col-span-1 rtl:text-left">مبلغ (تومان)</Label><Input id="withdraw-amount" type="number" value={withdrawAmount} onChange={(e) => setWithdrawAmount(e.target.value)} className="col-span-3" disabled={isSubmittingWithdraw} required /></div>
              <div className="grid grid-cols-4 items-center gap-4"><Label htmlFor="withdraw-bank-id" className="text-right col-span-1 rtl:text-left">شناسه حساب بانکی</Label><Input id="withdraw-bank-id" type="number" value={withdrawBankAccountId} onChange={(e) => setWithdrawBankAccountId(e.target.value)} className="col-span-3" disabled={isSubmittingWithdraw} required placeholder="مثلا: 123" /></div>
              <div className="grid grid-cols-4 items-center gap-4"><Label htmlFor="withdraw-mfa" className="text-right col-span-1 rtl:text-left">کد تایید ۲ عاملی</Label><Input id="withdraw-mfa" type="text" value={withdrawMfaCode} onChange={(e) => setWithdrawMfaCode(e.target.value)} className="col-span-3" disabled={isSubmittingWithdraw} required maxLength={6} placeholder="123456" /></div>
              <div className="grid grid-cols-4 items-center gap-4"><Label htmlFor="withdraw-description" className="text-right col-span-1 rtl:text-left">توضیحات (اختیاری)</Label><Input id="withdraw-description" value={withdrawDescription} onChange={(e) => setWithdrawDescription(e.target.value)} className="col-span-3" disabled={isSubmittingWithdraw} /></div>
            </div>
            <DialogFooter><DialogClose asChild><Button type="button" variant="outline" disabled={isSubmittingWithdraw}>انصراف</Button></DialogClose><Button type="submit" disabled={isSubmittingWithdraw}>{isSubmittingWithdraw && <Loader2 className="ml-2 h-4 w-4 animate-spin" />}ثبت درخواست برداشت</Button></DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}

function GoldWalletWidget({ widget }: { widget: WidgetConfig }) {
  const { getWallet, isAuthenticated, isLoadingSession } = useApiClient();
  const [xauWallet, setXauWallet] = useState<WalletItem | null>(null);
  const [isLoading, setIsLoading] = useState(true);

function GoldWalletWidget({ widget }: { widget: WidgetConfig }) {
  const { getWallet, isAuthenticated, isLoadingSession, buyGold, sellGold } = useApiClient();
  const { toast } = useToast();

  const [xauWallet, setXauWallet] = useState<WalletItem | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [isBuyGoldModalOpen, setIsBuyGoldModalOpen] = useState(false);
  const [buyGoldAmount, setBuyGoldAmount] = useState('');
  const [buyGoldPrice, setBuyGoldPrice] = useState(widget.settings?.goldPricePerGram?.toString() || '3500000');
  const [isSubmittingBuyGold, setIsSubmittingBuyGold] = useState(false);

  const [isSellGoldModalOpen, setIsSellGoldModalOpen] = useState(false);
  const [sellGoldAmount, setSellGoldAmount] = useState('');
  const [sellGoldPrice, setSellGoldPrice] = useState(widget.settings?.goldPricePerGram || '3500000'); // Pre-fill with a price
  const [isSubmittingSellGold, setIsSubmittingSellGold] = useState(false);

  const fetchXauWallet = useCallback(async () => {
    if (!isAuthenticated) return;
    setIsLoading(true);
    setError(null);
    try {
      const data = await getWallet();
      if (data && data.wallets) {
        const foundWallet = data.wallets.find(w => w.currency === 'XAU');
        setXauWallet(foundWallet || null);
        if (!foundWallet && !error) setError("کیف پول طلا یافت نشد.");
      } else if (!error) {
        setError("اطلاعات کیف پول دریافت نشد.");
        setXauWallet(null);
      }
    } catch (e:any) {
      if(!error) setError(e.message || "خطا در دریافت اطلاعات کیف پول طلا.");
      setXauWallet(null);
    } finally {
      setIsLoading(false);
    }
  }, [getWallet, isAuthenticated, error]);

  useEffect(() => {
    if(isAuthenticated) fetchXauWallet();
    else if (!isLoadingSession) setIsLoading(false);
  }, [isAuthenticated, isLoadingSession, fetchXauWallet]);

  const handleBuyGoldSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if(!buyGold) return;
    setIsSubmittingBuyGold(true);
    const amountNum = parseFloat(buyGoldAmount);
    const priceNum = parseFloat(buyGoldPrice);
    if (isNaN(amountNum) || amountNum <= 0 || isNaN(priceNum) || priceNum <= 0) {
      toast({ title: "خطا", description: "مقدار و قیمت معتبر وارد کنید.", variant: "destructive" });
      setIsSubmittingBuyGold(false); return;
    }
    try {
      const result = await buyGold(amountNum, priceNum);
      if (result?.success) {
        toast({ title: "موفق", description: `سفارش خرید ${amountNum} گرم طلا ثبت شد.` });
        setIsBuyGoldModalOpen(false);
        fetchXauWallet();
      } else {
        toast({ title: "خطا", description: result?.error || "ثبت سفارش خرید با مشکل مواجه شد.", variant: "destructive" });
      }
    } catch (err: any) {
      toast({ title: "خطای سیستمی", description: err.message || "مشکلی در سیستم رخ داده است.", variant: "destructive" });
    } finally {
      setIsSubmittingBuyGold(false);
    }
  };

  const handleSellGoldSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if(!sellGold) return;
    setIsSubmittingSellGold(true);
    const amountNum = parseFloat(sellGoldAmount);
    const priceNum = parseFloat(sellGoldPrice);
    if (isNaN(amountNum) || amountNum <= 0 || isNaN(priceNum) || priceNum <= 0) {
      toast({ title: "خطا", description: "مقدار و قیمت معتبر وارد کنید.", variant: "destructive" });
      setIsSubmittingSellGold(false); return;
    }
    if (xauWallet && amountNum > xauWallet.balance) {
      toast({ title: "خطا", description: "موجودی طلای شما کافی نیست.", variant: "destructive" });
      setIsSubmittingSellGold(false); return;
    }
    try {
      const result = await sellGold(amountNum, priceNum);
      if (result?.success) {
        toast({ title: "موفق", description: `سفارش فروش ${amountNum} گرم طلا ثبت شد.` });
        setIsSellGoldModalOpen(false);
        fetchXauWallet();
      } else {
        toast({ title: "خطا", description: result?.error || "ثبت سفارش فروش با مشکل مواجه شد.", variant: "destructive" });
      }
    } catch (err: any) {
      toast({ title: "خطای سیستمی", description: err.message || "مشکلی در سیستم رخ داده است.", variant: "destructive" });
    } finally {
      setIsSubmittingSellGold(false);
    }
  };

  if (isLoading || isLoadingSession) {
    return <div className="animate-pulse space-y-2 p-3"><div className="h-6 bg-muted-foreground/25 rounded w-1/2"></div><div className="h-8 bg-muted-foreground/25 rounded w-3/4"></div><div className="h-4 bg-muted-foreground/25 rounded w-1/2"></div></div>;
  }
  if (error && !xauWallet) return <div className="text-destructive p-3">{error}</div>;
  if (!isAuthenticated && !xauWallet) return <div className="text-muted-foreground p-3 text-center">برای مشاهده اطلاعات وارد شوید.</div>;
  if (!xauWallet) return <div className="text-muted-foreground p-3 text-center">کیف پول طلا یافت نشد.</div>;

  const goldPricePerGram = widget.settings?.goldPricePerGram || 3500000;
  const goldValueInIrt = (xauWallet.balance || 0) * goldPricePerGram;

  return (
    <>
      <div className="space-y-2 p-3">
        <div className="text-sm text-muted-foreground">موجودی طلا</div>
        <div className="text-2xl font-bold">{(xauWallet.balance || 0).toFixed(4)} گرم</div>
        <div className="text-sm text-green-500">معادل {goldValueInIrt.toLocaleString('fa-IR')} تومان</div>
        <div className="pt-3 flex space-x-2 rtl:space-x-reverse">
          <Button size="sm" variant="default" className="flex-1" onClick={() => setIsBuyGoldModalOpen(true)}>خرید طلا</Button>
          <Button size="sm" variant="outline" className="flex-1" onClick={() => setIsSellGoldModalOpen(true)}>فروش طلا</Button>
        </div>
      </div>

      {/* Buy Gold Modal */}
      <Dialog open={isBuyGoldModalOpen} onOpenChange={(isOpen) => { setIsBuyGoldModalOpen(isOpen); if(!isOpen) { setBuyGoldAmount(''); /* setBuyGoldPrice(''); // Keep price potentially */ setIsSubmittingBuyGold(false);} }}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader><DialogTitle>خرید طلا</DialogTitle><DialogDescription>مقدار طلا برای خرید و قیمت هر گرم را وارد کنید.</DialogDescription></DialogHeader>
          <form onSubmit={handleBuyGoldSubmit}>
            <div className="grid gap-4 py-4">
              <div className="grid grid-cols-4 items-center gap-4"><Label htmlFor="buy-gold-amount" className="text-right rtl:text-left col-span-1">مقدار (گرم)</Label><Input id="buy-gold-amount" type="number" value={buyGoldAmount} onChange={(e) => setBuyGoldAmount(e.target.value)} className="col-span-3" disabled={isSubmittingBuyGold} required /></div>
              <div className="grid grid-cols-4 items-center gap-4"><Label htmlFor="buy-gold-price" className="text-right rtl:text-left col-span-1">قیمت هر گرم (تومان)</Label><Input id="buy-gold-price" type="number" value={buyGoldPrice} onChange={(e) => setBuyGoldPrice(e.target.value)} className="col-span-3" disabled={isSubmittingBuyGold} required /></div>
            </div>
            <DialogFooter><DialogClose asChild><Button type="button" variant="outline" disabled={isSubmittingBuyGold}>انصراف</Button></DialogClose><Button type="submit" disabled={isSubmittingBuyGold}>{isSubmittingBuyGold && <Loader2 className="ml-2 h-4 w-4 animate-spin" />}ثبت خرید</Button></DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Sell Gold Modal */}
      <Dialog open={isSellGoldModalOpen} onOpenChange={(isOpen) => { setIsSellGoldModalOpen(isOpen); if(!isOpen) { setSellGoldAmount(''); /* setSellGoldPrice(''); */ setIsSubmittingSellGold(false); }}}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader><DialogTitle>فروش طلا</DialogTitle><DialogDescription>مقدار طلا برای فروش و قیمت هر گرم را وارد کنید.</DialogDescription></DialogHeader>
          <form onSubmit={handleSellGoldSubmit}>
            <div className="grid gap-4 py-4">
              <div className="grid grid-cols-4 items-center gap-4"><Label htmlFor="sell-gold-amount" className="text-right rtl:text-left col-span-1">مقدار (گرم)</Label><Input id="sell-gold-amount" type="number" value={sellGoldAmount} onChange={(e) => setSellGoldAmount(e.target.value)} className="col-span-3" disabled={isSubmittingSellGold} required /></div>
              <div className="grid grid-cols-4 items-center gap-4"><Label htmlFor="sell-gold-price" className="text-right rtl:text-left col-span-1">قیمت هر گرم (تومان)</Label><Input id="sell-gold-price" type="number" value={sellGoldPrice} onChange={(e) => setSellGoldPrice(e.target.value)} className="col-span-3" disabled={isSubmittingSellGold} required /></div>
            </div>
            <DialogFooter><DialogClose asChild><Button type="button" variant="outline" disabled={isSubmittingSellGold}>انصراف</Button></DialogClose><Button type="submit" disabled={isSubmittingSellGold}>{isSubmittingSellGold && <Loader2 className="ml-2 h-4 w-4 animate-spin" />}ثبت فروش</Button></DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}

function RecentTransactionsWidget({ widget }: { widget: WidgetConfig }) {
  const { getTransactions, isAuthenticated, isLoadingSession } = useApiClient();
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const limit = widget.settings?.pageSize || 5;

  const fetchTransactionsData = useCallback(async () => {
    if (!isAuthenticated) return;
    setIsLoading(true);
    setError(null);
    try {
      const data = await getTransactions({ limit });
      if (data) {
        setTransactions(data);
      } else {
        setError("تراکنشی یافت نشد یا خطایی رخ داده است.");
        setTransactions([]);
      }
    } catch (e: any) {
      setError(e.message || "خطا در بارگذاری تراکنش‌ها.");
      setTransactions([]);
    } finally {
      setIsLoading(false);
    }
  }, [getTransactions, isAuthenticated, limit]);

  useEffect(() => {
    if(isAuthenticated) fetchTransactionsData();
    else if(!isLoadingSession) setIsLoading(false);
  }, [isAuthenticated, isLoadingSession, fetchTransactionsData]);

  if (isLoading || isLoadingSession) {
    return <div className="space-y-3 p-3">
      {Array.from({ length: limit }).map((_, i) => (
        <div key={i} className="flex justify-between animate-pulse pb-2 border-b border-border last:border-b-0">
          <div className="space-y-1"><div className="h-4 bg-muted-foreground/25 rounded w-20"></div><div className="h-3 bg-muted-foreground/25 rounded w-16"></div></div>
          <div className="h-4 bg-muted-foreground/25 rounded w-24 self-center"></div>
        </div>
      ))}
    </div>;
  }

  if (error) return <div className="text-destructive p-3">خطا: {error}</div>;
  if (!isAuthenticated && transactions.length === 0) return <div className="text-muted-foreground p-3 text-center">برای مشاهده اطلاعات وارد شوید.</div>;
  if (transactions.length === 0) return <div className="text-center py-4 text-muted-foreground">تراکنشی یافت نشد.</div>;

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return new Intl.DateTimeFormat('fa-IR').format(date);
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed': return 'text-success';
      case 'pending': return 'text-amber-500';
      case 'failed': return 'text-destructive';
      default: return 'text-muted-foreground';
    }
  };

  const getAmountColor = (type: string) => {
    switch (type) {
      case 'deposit':
      case 'sell': return 'text-success';
      case 'buy':
      case 'withdraw': return 'text-destructive';
      default: return '';
    }
  };

  return (
    <div className="space-y-3">
      {transactions.map((tx, i) => (
        <div key={tx.id} className="flex justify-between border-b border-border pb-2">
          <div>
            <div className="text-sm font-medium">
              {tx.description}
            </div>
            <div className="text-xs text-muted-foreground flex items-center">
              {formatDate(tx.timestamp)}
              <span className={`ml-2 text-[10px] px-1 rounded ${getStatusColor(tx.status)}`}>
                {tx.status === 'completed' ? 'انجام شده' : 
                 tx.status === 'pending' ? 'در حال انجام' : 'ناموفق'}
              </span>
            </div>
          </div>
          <div className={`text-sm font-medium ${getAmountColor(tx.type)}`}>
            {tx.type === 'deposit' || tx.type === 'sell' ? '+' : '-'}{(tx.amount / 10000).toLocaleString()} تومان
          </div>
        </div>
      ))}
      
      <div className="mt-2 pt-2 border-t border-border">
        <Button variant="ghost" size="sm" className="text-xs text-primary w-full">
          مشاهده تمام تراکنش‌ها
        </Button>
      </div>
    </div>
  );
}

function NotificationsWidget({ widget }: { widget: WidgetConfig }) {
  const [notifications, setNotifications] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const limit = widget.settings?.limit || 5;
  const showUnreadOnly = widget.settings?.showUnreadOnly === true;
  
  useEffect(() => {
    const fetchNotifications = async () => {
      try {
        const filter = showUnreadOnly ? 'unread' : 'all';
        const response = await fetch(`/api/notifications?filter=${filter}&limit=${limit}`);
        if (!response.ok) throw new Error('Failed to fetch notifications');
        const result = await response.json();
        setNotifications(result.data);
      } catch (error) {
        console.error('Error fetching notifications:', error);
      } finally {
        setLoading(false);
      }
    };
    
    fetchNotifications();
  }, [limit, showUnreadOnly]);

  const markAsRead = async (id: string) => {
    try {
      await fetch('/api/notifications', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ id })
      });
      // Update local state to mark as read
      setNotifications(notifications.map(notification => 
        notification.id === id ? { ...notification, isRead: true } : notification
      ));
    } catch (error) {
      console.error('Error marking notification as read:', error);
    }
  };

  if (loading) {
    return <div className="space-y-3">
      {Array.from({ length: limit }).map((_, i) => (
        <div key={i} className="bg-muted p-2 rounded-lg animate-pulse">
          <div className="h-4 bg-muted-foreground/25 rounded w-3/4 mb-1"></div>
          <div className="h-3 bg-muted-foreground/25 rounded w-1/2"></div>
        </div>
      ))}
    </div>;
  }

  if (notifications.length === 0) {
    return <div className="text-center py-4 text-muted-foreground">
      اعلانی یافت نشد
    </div>;
  }

  return (
    <div className="space-y-2">
      {notifications.map(notification => (
        <div 
          key={notification.id} 
          className={`bg-muted p-2 rounded-lg text-sm ${!notification.isRead ? 'border-r-2 border-primary' : ''}`}
          onClick={() => !notification.isRead && markAsRead(notification.id)}
        >
          <div className="font-medium">{notification.title}</div>
          <div className="text-xs text-muted-foreground">{notification.message}</div>
          <div className="text-xs text-muted-foreground mt-1">{notification.date}</div>
        </div>
      ))}
      
      <div className="mt-2 pt-2 border-t border-border">
        <Button variant="ghost" size="sm" className="text-xs text-primary w-full">
          مشاهده تمام اعلان‌ها
        </Button>
      </div>
    </div>
  );
}

function ChartWidget({ widget }: { widget: WidgetConfig }) {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [period, setPeriod] = useState<string>(widget.settings?.period || 'day');

  useEffect(() => {
    const fetchData = async () => {
      try {
        const response = await fetch(`/api/market/gold-price?period=${period}`);
        if (!response.ok) throw new Error('Failed to fetch gold price data');
        const result = await response.json();
        setData(result.data);
      } catch (error) {
        console.error('Error fetching gold price chart data:', error);
      } finally {
        setLoading(false);
      }
    };
    
    fetchData();
  }, [period]);

  if (loading) {
    return <div className="h-[150px] bg-muted/20 rounded-md flex items-center justify-center animate-pulse">
      <div className="w-12 h-12 border-2 border-primary border-t-transparent rounded-full animate-spin"></div>
    </div>;
  }

  // In a real implementation, you would use a charting library like Chart.js or Recharts
  // For this example, we'll just render a placeholder
  return (
    <div>
      <div className="flex justify-between items-center mb-4">
        <div className="font-medium">قیمت فعلی: {data?.[data?.length - 1]?.price.toLocaleString()} تومان</div>
        <div className="flex space-x-1">
          {['day', 'week', 'month'].map((p) => (
            <Button
              key={p}
              size="sm"
              variant={p === period ? 'default' : 'outline'}
              onClick={() => setPeriod(p)}
              className="text-xs px-2 py-1 h-7"
            >
              {p === 'day' ? 'روز' : p === 'week' ? 'هفته' : 'ماه'}
            </Button>
          ))}
        </div>
      </div>
      <div className="h-[150px] bg-muted/20 rounded-md flex items-center justify-center">
        <LineChartIcon className="w-12 h-12 text-muted-foreground" />
      </div>
      <div className="text-xs text-muted-foreground text-center mt-2">
        {period === 'day' ? '24 ساعت گذشته' : 
         period === 'week' ? '7 روز گذشته' : 
         '30 روز گذشته'}
      </div>
    </div>
  );
}

function PortfolioChartWidget({ widget }: { widget: WidgetConfig }) {
  return <div className="h-[150px] bg-muted/20 rounded-md flex items-center justify-center">
    <BarChartIcon className="w-12 h-12 text-muted-foreground" />
    <span className="ml-2 text-muted-foreground">نمودار ارزش دارایی</span>
  </div>;
}

function QuickActionsWidget({ widget }: { widget: WidgetConfig }) {
  const actions = widget.settings?.actions || ['buy', 'sell', 'deposit', 'withdraw'];
  
  const getActionLabel = (action: string) => {
    switch(action) {
      case 'buy': return 'خرید طلا';
      case 'sell': return 'فروش طلا';
      case 'deposit': return 'افزایش موجودی';
      case 'withdraw': return 'برداشت وجه';
      default: return action;
    }
  };
  
  const handleAction = (action: string) => {
    switch(action) {
      case 'buy':
        window.location.href = '/trading/buy';
        break;
      case 'sell':
        window.location.href = '/trading/sell';
        break;
      case 'deposit':
        window.location.href = '/funds/deposit';
        break;
      case 'withdraw':
        window.location.href = '/funds/withdraw';
        break;
      default:
        console.log(`Action ${action} not implemented`);
    }
  };
  
  return (
    <div className="grid grid-cols-2 gap-2">
      {actions.map(action => (
        <Button 
          key={action}
          onClick={() => handleAction(action)}
          variant={action === 'buy' ? 'default' : 'outline'}
          className="text-sm py-2 h-auto"
        >
          {getActionLabel(action)}
        </Button>
      ))}
    </div>
  );
}

// Placeholder implementations for other widget types
function ActiveOrdersWidget({ widget }: { widget: WidgetConfig }) {
  return (
    <div className="text-center py-6">
      <div className="text-muted-foreground">سفارشات فعال</div>
      <div className="mt-2">در حال حاضر سفارش فعالی ندارید</div>
    </div>
  );
}

function RewardsWidget({ widget }: { widget: WidgetConfig }) {
  return (
    <div className="text-center py-6">
      <div className="text-muted-foreground">امتیازات</div>
      <div className="text-2xl font-bold mt-2">320</div>
      <div className="text-sm text-muted-foreground">امتیاز قابل استفاده</div>
    </div>
  );
} 