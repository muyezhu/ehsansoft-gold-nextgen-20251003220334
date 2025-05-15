"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardContent, CardDescription, CardFooter } from "@/components/ui/card";
import { Alert, AlertTitle, AlertDescription } from "@/components/ui/alert";
import { Loader2, AlertCircle, Check, ExternalLink } from "lucide-react";
import axios from "axios";

/**
 * This is a test page for the Zarinpal payment gateway integration.
 * It allows creating test deposits with different amounts and checking the status
 * of existing transactions.
 */
export default function TestPaymentPage() {
  const router = useRouter();
  const [amount, setAmount] = useState("");
  const [transactionId, setTransactionId] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isCheckingStatus, setIsCheckingStatus] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);

  /**
   * Create a test deposit
   */
  const handleCreateDeposit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setResult(null);
    setIsLoading(true);

    try {
      // Validate amount
      const amountValue = parseInt(amount.replace(/,/g, ""));
      if (isNaN(amountValue) || amountValue <= 0) {
        throw new Error("Please enter a valid amount");
      }

      // Call the API
      const response = await axios.post("/api/deposits", {
        amount: amountValue,
        description: "Test deposit for Zarinpal integration",
        return_url: window.location.origin + "/funds/deposit/test-payment",
      });

      // Show result
      setResult({
        success: true,
        data: response.data,
        message: "Deposit created successfully. Click the link to proceed to payment.",
      });

      // Store transaction ID for later checking
      if (response.data.transaction_id) {
        setTransactionId(response.data.transaction_id);
      }
    } catch (err: any) {
      console.error("Error creating deposit:", err);
      setError(err.response?.data?.error || err.message || "An error occurred while creating the deposit");
    } finally {
      setIsLoading(false);
    }
  };

  /**
   * Check the status of a transaction
   */
  const handleCheckStatus = async () => {
    if (!transactionId) {
      setError("Please enter a transaction ID");
      return;
    }

    setError(null);
    setResult(null);
    setIsCheckingStatus(true);

    try {
      const response = await axios.get(`/api/callback/check/${transactionId}`);
      
      setResult({
        success: response.data.success,
        data: response.data,
        message: response.data.message,
      });
    } catch (err: any) {
      console.error("Error checking transaction status:", err);
      setError(err.response?.data?.error || err.message || "An error occurred while checking the transaction status");
    } finally {
      setIsCheckingStatus(false);
    }
  };

  /**
   * Go to the payment page for the created transaction
   */
  const goToPayment = () => {
    if (result?.data?.payment_url) {
      window.location.href = result.data.payment_url;
    }
  };

  return (
    <div className="container py-12 max-w-3xl">
      <h1 className="text-3xl font-bold mb-8">Payment Gateway Test</h1>
      
      {error && (
        <Alert variant="destructive" className="mb-6">
          <AlertCircle className="h-4 w-4" />
          <AlertTitle>Error</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}
      
      {result && (
        <Alert className={`mb-6 ${result.success ? "bg-green-50 text-green-800 border-green-200" : "bg-amber-50 text-amber-800 border-amber-200"}`}>
          <div className="flex items-center">
            {result.success ? <Check className="h-4 w-4 text-green-500 mr-2" /> : <AlertCircle className="h-4 w-4 text-amber-500 mr-2" />}
            <AlertTitle>{result.success ? "Success" : "Information"}</AlertTitle>
          </div>
          <AlertDescription className="mt-2">
            {result.message}
            
            {result.data && (
              <div className="mt-4 p-4 bg-white rounded border border-gray-200 overflow-auto text-sm">
                <pre className="text-xs text-gray-700">{JSON.stringify(result.data, null, 2)}</pre>
              </div>
            )}
            
            {result.data?.payment_url && (
              <Button 
                onClick={goToPayment} 
                className="mt-3 bg-blue-600 hover:bg-blue-700"
              >
                <ExternalLink className="mr-2 h-4 w-4" />
                Proceed to Payment
              </Button>
            )}
          </AlertDescription>
        </Alert>
      )}
      
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Create Test Deposit</CardTitle>
            <CardDescription>
              Create a test deposit transaction with Zarinpal
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleCreateDeposit}>
              <div className="space-y-4">
                <div className="space-y-2">
                  <label htmlFor="amount" className="text-sm font-medium">
                    Amount (IRT)
                  </label>
                  <Input
                    id="amount"
                    placeholder="Enter amount in Iranian Rials"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    required
                  />
                  <p className="text-xs text-gray-500">
                    Recommended: Use 10,000 IRT for testing.
                  </p>
                </div>
              </div>
              
              <Button
                type="submit"
                className="w-full mt-4"
                disabled={isLoading}
              >
                {isLoading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Creating...
                  </>
                ) : (
                  "Create Deposit"
                )}
              </Button>
            </form>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader>
            <CardTitle>Check Transaction Status</CardTitle>
            <CardDescription>
              Verify the status of an existing transaction
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="space-y-2">
                <label htmlFor="transaction-id" className="text-sm font-medium">
                  Transaction ID
                </label>
                <Input
                  id="transaction-id"
                  placeholder="Enter transaction ID"
                  value={transactionId}
                  onChange={(e) => setTransactionId(e.target.value)}
                  required
                />
              </div>
              
              <Button
                onClick={handleCheckStatus}
                className="w-full"
                disabled={isCheckingStatus || !transactionId}
              >
                {isCheckingStatus ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Checking...
                  </>
                ) : (
                  "Check Status"
                )}
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
      
      <div className="mt-8">
        <h2 className="text-xl font-semibold mb-4">Testing Instructions</h2>
        <ol className="list-decimal pl-5 space-y-2">
          <li>Enter an amount (e.g., 10,000 IRT) and click "Create Deposit"</li>
          <li>When successful, click "Proceed to Payment" to go to the Zarinpal gateway</li>
          <li>On the Zarinpal sandbox page, you can simulate successful or failed payments</li>
          <li>After completion, you'll be redirected back to the deposit page</li>
          <li>Use the transaction ID to check the status of the payment</li>
        </ol>
        
        <div className="bg-blue-50 p-4 rounded-md mt-4 text-blue-700 text-sm">
          <strong>Note:</strong> This is a test environment. No actual payments are processed.
          The Zarinpal sandbox allows you to test the payment flow without real transactions.
        </div>
      </div>
    </div>
  );
} 