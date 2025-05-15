"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Loader2, AlertCircle } from "lucide-react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import * as z from "zod";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useUserWallets } from "@/hooks/useUserWallets";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import PhoneVerificationModal from "@/components/security/PhoneVerificationModal";

// Define the form schema with validation
const withdrawalSchema = z.object({
  amount: z
    .string()
    .min(1, "Amount is required")
    .refine((val) => !isNaN(parseFloat(val)), {
      message: "Amount must be a valid number",
    })
    .refine((val) => parseFloat(val) > 0, {
      message: "Amount must be greater than zero",
    }),
  accountNumber: z
    .string()
    .min(16, "Account number must be at least 16 digits")
    .max(26, "Account number must be at most 26 digits")
    .regex(/^\d+$/, "Account number can only contain digits"),
  accountName: z
    .string()
    .min(3, "Account name must be at least 3 characters")
    .max(100, "Account name must be at most 100 characters"),
  description: z.string().optional(),
});

// Define high-risk threshold (in IRT)
const HIGH_RISK_THRESHOLD = 2000000000; // 2 billion IRT

export default function WithdrawalForm() {
  const router = useRouter();
  const { wallets, isLoading: isLoadingWallets } = useUserWallets();
  
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [showPhoneVerification, setShowPhoneVerification] = useState(false);
  const [pendingWithdrawal, setPendingWithdrawal] = useState<z.infer<typeof withdrawalSchema> | null>(null);
  
  // Get the IRT wallet balance
  const irtWallet = wallets?.find((wallet) => wallet.currency === "IRT");
  const irtBalance = irtWallet?.balance || 0;

  // Initialize form
  const form = useForm<z.infer<typeof withdrawalSchema>>({
    resolver: zodResolver(withdrawalSchema),
    defaultValues: {
      amount: "",
      accountNumber: "",
      accountName: "",
      description: "",
    },
  });

  // Check if amount exceeds high-risk threshold
  const isHighRiskAmount = (amount: string) => {
    const numAmount = parseFloat(amount);
    return !isNaN(numAmount) && numAmount >= HIGH_RISK_THRESHOLD;
  };

  // Handle form submission
  const onSubmit = async (data: z.infer<typeof withdrawalSchema>) => {
    setError("");
    
    // Check if amount exceeds balance
    const withdrawalAmount = parseFloat(data.amount);
    if (withdrawalAmount > irtBalance) {
      setError("Withdrawal amount exceeds your balance");
      return;
    }
    
    // Check if this is a high-risk transaction requiring phone verification
    if (isHighRiskAmount(data.amount)) {
      // Store the pending withdrawal and show verification
      setPendingWithdrawal(data);
      setShowPhoneVerification(true);
      return;
    }
    
    // If not high-risk, proceed with withdrawal
    processWithdrawal(data);
  };

  // Process withdrawal after all checks pass
  const processWithdrawal = async (data: z.infer<typeof withdrawalSchema>) => {
    try {
      setIsSubmitting(true);
      
      // Call withdrawal API
      const response = await fetch("/api/funds/withdraw", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          amount: parseFloat(data.amount),
          account_number: data.accountNumber,
          account_name: data.accountName,
          description: data.description || "",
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
              type="submit"
              onClick={form.handleSubmit(onSubmit)}
              disabled={isSubmitting || isLoadingWallets}
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Processing...
                </>
              ) : (
                "Submit Withdrawal"
              )}
            </Button>
          </div>
        </CardFooter>
      </Card>
      
      {/* Phone verification modal for high-risk transactions */}
      <PhoneVerificationModal
        isOpen={showPhoneVerification}
        onClose={() => setShowPhoneVerification(false)}
        onVerified={handleVerificationSuccess}
        transactionType="withdrawal"
        transactionAmount={pendingWithdrawal?.amount ? `${parseInt(pendingWithdrawal.amount).toLocaleString()} IRT` : undefined}
      />
    </>
  );
} 