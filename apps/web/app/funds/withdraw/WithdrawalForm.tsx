"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Loader2, AlertCircle } from "lucide-react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useUserWallets } from "@/hooks/useUserWallets";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import PhoneVerificationModal from "@/components/security/PhoneVerificationModal";
import { 
  isHighRiskAmount, 
  withdrawalSchema, 
  type WithdrawalFormValues, 
  calculateWithdrawalFee 
} from "@/lib/validation/withdrawal";

export default function WithdrawalForm() {
  const router = useRouter();
  const { wallets, isLoading: isLoadingWallets } = useUserWallets();
  
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [showPhoneVerification, setShowPhoneVerification] = useState(false);
  const [pendingWithdrawal, setPendingWithdrawal] = useState<WithdrawalFormValues | null>(null);
  
  // Get the IRT wallet balance
  const irtWallet = wallets?.find((wallet) => wallet.currency === "IRT");
  const irtBalance = irtWallet?.balance || 0;

  // Initialize form
  const form = useForm<WithdrawalFormValues>({
    resolver: zodResolver(withdrawalSchema),
    defaultValues: {
      amount: "",
      accountNumber: "",
      accountName: "",
      description: "",
    },
  });

  // Handle form submission
  const onSubmit = async (data: WithdrawalFormValues) => {
    setError("");
    
    // Check if amount exceeds balance
    const withdrawalAmount = parseFloat(data.amount);
    
    // Calculate fee
    const fee = calculateWithdrawalFee(withdrawalAmount);
    const totalWithdrawalAmount = withdrawalAmount + fee;
    
    if (totalWithdrawalAmount > irtBalance) {
      setError(`Withdrawal amount plus fee (${fee.toLocaleString()} IRT) exceeds your balance`);
      return;
    }
    
    // Check if this is a high-risk transaction requiring phone verification
    if (isHighRiskAmount(withdrawalAmount)) {
      // Store the pending withdrawal and show verification
      setPendingWithdrawal(data);
      setShowPhoneVerification(true);
      return;
    }
    
    // If not high-risk, proceed with withdrawal
    processWithdrawal(data);
  };

  // Process withdrawal after all checks pass
  const processWithdrawal = async (data: WithdrawalFormValues) => {
    try {
      setIsSubmitting(true);
      
      const withdrawalAmount = parseFloat(data.amount);
      const fee = calculateWithdrawalFee(withdrawalAmount);
      
      // Call withdrawal API
      const response = await fetch("/api/funds/withdraw", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          amount: withdrawalAmount,
          fee: fee,
          account_number: data.accountNumber,
          account_name: data.accountName,
          description: data.description || "",
          is_high_risk: isHighRiskAmount(withdrawalAmount),
        }),
      });
      
      const result = await response.json();
      
      if (response.ok) {
        toast.success("Withdrawal request submitted successfully");
        
        // Redirect to history page
        router.push("/funds/history");
      } else {
        setError(result.message || "Failed to process withdrawal request");
        toast.error(result.message || "Failed to process withdrawal request");
      }
    } catch (error) {
      console.error("Error processing withdrawal:", error);
      setError("An unexpected error occurred. Please try again.");
      toast.error("An unexpected error occurred. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  // Handle verification success
  const handleVerificationSuccess = () => {
    if (pendingWithdrawal) {
      // Process the pending withdrawal
      processWithdrawal(pendingWithdrawal);
      setPendingWithdrawal(null);
    }
  };

  // Calculate current fee for display
  const currentAmount = parseFloat(form.watch("amount") || "0");
  const currentFee = !isNaN(currentAmount) ? calculateWithdrawalFee(currentAmount) : 0;
  const totalAmount = currentAmount + currentFee;

  return (
    <>
      <Card className="w-full max-w-lg">
        <CardHeader>
          <CardTitle>Withdraw Funds</CardTitle>
          <CardDescription>
            Withdraw funds to your bank account
          </CardDescription>
        </CardHeader>
        <CardContent>
          {error && (
            <Alert variant="destructive" className="mb-4">
              <AlertCircle className="h-4 w-4" />
              <AlertTitle>Error</AlertTitle>
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}
          
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <FormField
                control={form.control}
                name="amount"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Amount (IRT)</FormLabel>
                    <FormControl>
                      <Input
                        placeholder="1000000"
                        {...field}
                        disabled={isSubmitting}
                      />
                    </FormControl>
                    <FormDescription>
                      Available balance: {irtBalance.toLocaleString()} IRT
                      {currentAmount > 0 && (
                        <>
                          <br />
                          Fee: {currentFee.toLocaleString()} IRT
                          <br />
                          Total: {totalAmount.toLocaleString()} IRT
                        </>
                      )}
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <FormField
                control={form.control}
                name="accountNumber"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Account Number</FormLabel>
                    <FormControl>
                      <Input
                        placeholder="IR062960000000100324200001"
                        {...field}
                        disabled={isSubmitting}
                      />
                    </FormControl>
                    <FormDescription>
                      Your bank account number (Sheba)
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <FormField
                control={form.control}
                name="accountName"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Account Holder Name</FormLabel>
                    <FormControl>
                      <Input
                        placeholder="Full Name"
                        {...field}
                        disabled={isSubmitting}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <FormField
                control={form.control}
                name="description"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Description (Optional)</FormLabel>
                    <FormControl>
                      <Input
                        placeholder="Purpose of withdrawal"
                        {...field}
                        disabled={isSubmitting}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </form>
          </Form>
        </CardContent>
        <CardFooter>
          <div className="flex w-full justify-between">
            <Button
              variant="outline"
              onClick={() => router.push("/funds/history")}
              disabled={isSubmitting}
            >
              Cancel
            </Button>
            <Button
              onClick={form.handleSubmit(onSubmit)}
              disabled={isSubmitting || isLoadingWallets}
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Processing...
                </>
              ) : (
                "Withdraw"
              )}
            </Button>
          </div>
        </CardFooter>
      </Card>
      
      {showPhoneVerification && (
        <PhoneVerificationModal
          isOpen={showPhoneVerification}
          onClose={() => {
            setShowPhoneVerification(false);
            setPendingWithdrawal(null);
          }}
          onSuccess={handleVerificationSuccess}
          title="Verify High-Value Withdrawal"
          description="For security reasons, we need to verify your identity for this high-value withdrawal."
        />
      )}
    </>
  );
} 