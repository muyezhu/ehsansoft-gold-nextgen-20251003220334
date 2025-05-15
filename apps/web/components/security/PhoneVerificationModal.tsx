"use client";

import { useState, useCallback, useEffect } from "react";
import { toast } from "sonner";
import { Loader2, Phone, ShieldCheck } from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";

// Define verification states
type VerificationState = "PHONE_ENTRY" | "OTP_ENTRY" | "VERIFYING" | "VERIFIED" | "ERROR";

// Define form schemas
const phoneSchema = z.object({
  phoneNumber: z
    .string()
    .min(10, "Phone number must be at least 10 digits")
    .max(15, "Phone number must be at most 15 digits")
    .refine((val) => /^[0-9+\s()-]+$/.test(val), {
      message: "Phone number can only contain digits, spaces, and +()-",
    }),
});

const otpSchema = z.object({
  code: z
    .string()
    .length(6, "OTP code must be exactly 6 digits")
    .regex(/^\d+$/, "OTP code must contain only digits"),
});

interface PhoneVerificationModalProps {
  isOpen: boolean;
  onClose: () => void;
  onVerified: () => void;
  transactionType?: string;
  transactionAmount?: string;
}

export default function PhoneVerificationModal({
  isOpen,
  onClose,
  onVerified,
  transactionType = "transaction",
  transactionAmount,
}: PhoneVerificationModalProps) {
  const [state, setState] = useState<VerificationState>("PHONE_ENTRY");
  const [phone, setPhone] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [verificationAttempts, setVerificationAttempts] = useState(0);

  // Phone form
  const phoneForm = useForm<z.infer<typeof phoneSchema>>({
    resolver: zodResolver(phoneSchema),
    defaultValues: {
      phoneNumber: "",
    },
  });

  // OTP form
  const otpForm = useForm<z.infer<typeof otpSchema>>({
    resolver: zodResolver(otpSchema),
    defaultValues: {
      code: "",
    },
  });

  // Reset modal state when closed
  useEffect(() => {
    if (!isOpen) {
      // Reset after closing animation completes
      const timeout = setTimeout(() => {
        setState("PHONE_ENTRY");
        setPhone("");
        setErrorMessage("");
        setVerificationAttempts(0);
        phoneForm.reset();
        otpForm.reset();
      }, 300);
      return () => clearTimeout(timeout);
    }
  }, [isOpen, phoneForm, otpForm]);

  // Send OTP code
  const sendOtp = useCallback(async (phoneNumber: string) => {
    try {
      setIsLoading(true);
      setErrorMessage("");

      const response = await fetch("/api/phone-verification/send-otp", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ phone_number: phoneNumber }),
      });

      const data = await response.json();

      if (response.ok && data.success) {
        // Store phone and move to OTP entry
        setPhone(phoneNumber);
        setState("OTP_ENTRY");

        // Setup countdown for resend
        setSecondsLeft(data.expires_in || 120);
        const countdown = setInterval(() => {
          setSecondsLeft((prev) => {
            if (prev <= 1) {
              clearInterval(countdown);
              return 0;
            }
            return prev - 1;
          });
        }, 1000);

        toast.success("Verification code sent to your phone");
        return true;
      } else {
        setErrorMessage(data.message || "Failed to send verification code");
        toast.error(data.message || "Failed to send verification code");
        return false;
      }
    } catch (error) {
      console.error("Error sending OTP:", error);
      setErrorMessage("An unexpected error occurred. Please try again.");
      toast.error("An unexpected error occurred. Please try again.");
      return false;
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Handle phone form submission
  const onPhoneSubmit = async (data: z.infer<typeof phoneSchema>) => {
    await sendOtp(data.phoneNumber);
  };

  // Handle OTP verification
  const onOtpSubmit = async (data: z.infer<typeof otpSchema>) => {
    try {
      setIsLoading(true);
      setErrorMessage("");

      const response = await fetch("/api/phone-verification/verify-otp", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ phone_number: phone, code: data.code }),
      });

      const result = await response.json();

      if (response.ok && result.success) {
        setState("VERIFIED");
        toast.success("Phone number verified successfully");
        
        // Call onVerified callback after a short delay
        setTimeout(() => {
          onVerified();
          onClose();
        }, 1500);
      } else {
        setVerificationAttempts((prev) => prev + 1);
        
        // After 3 failed attempts, go back to phone entry
        if (verificationAttempts >= 2) {
          setState("PHONE_ENTRY");
          setVerificationAttempts(0);
          setErrorMessage("Too many failed attempts. Please try again with a different phone number.");
        } else {
          setErrorMessage(result.message || "Invalid verification code");
        }
        
        toast.error(result.message || "Invalid verification code");
      }
    } catch (error) {
      console.error("Error verifying OTP:", error);
      setErrorMessage("An unexpected error occurred. Please try again.");
      toast.error("An unexpected error occurred. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  // Handle resend OTP
  const handleResendOtp = async () => {
    if (secondsLeft > 0 || !phone) return;
    await sendOtp(phone);
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-primary" />
            Verify for {transactionType}
          </DialogTitle>
          <DialogDescription>
            {transactionAmount 
              ? `This ${transactionType} of ${transactionAmount} requires phone verification for security.`
              : `This ${transactionType} requires phone verification for security.`
            }
          </DialogDescription>
        </DialogHeader>

        <div className="py-4">
          <AnimatePresence mode="wait">
            {state === "PHONE_ENTRY" && (
              <motion.div
                key="phone-entry"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.2 }}
              >
                <Form {...phoneForm}>
                  <form onSubmit={phoneForm.handleSubmit(onPhoneSubmit)} className="space-y-4">
                    <FormField
                      control={phoneForm.control}
                      name="phoneNumber"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Phone Number</FormLabel>
                          <FormControl>
                            <Input
                              placeholder="+989123456789"
                              {...field}
                              disabled={isLoading}
                            />
                          </FormControl>
                          <FormDescription>
                            Enter your phone number to receive a verification code
                          </FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    {errorMessage && (
                      <div className="text-sm font-medium text-destructive">
                        {errorMessage}
                      </div>
                    )}
                  </form>
                </Form>
              </motion.div>
            )}

            {state === "OTP_ENTRY" && (
              <motion.div
                key="otp-entry"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.2 }}
              >
                <Form {...otpForm}>
                  <form onSubmit={otpForm.handleSubmit(onOtpSubmit)} className="space-y-4">
                    <FormField
                      control={otpForm.control}
                      name="code"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Verification Code</FormLabel>
                          <FormControl>
                            <Input
                              placeholder="123456"
                              maxLength={6}
                              className="text-center text-lg tracking-widest"
                              {...field}
                              disabled={isLoading}
                            />
                          </FormControl>
                          <FormDescription>
                            Enter the 6-digit code sent to {phone}
                          </FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    {errorMessage && (
                      <div className="text-sm font-medium text-destructive">
                        {errorMessage}
                      </div>
                    )}
                    <div className="mt-2 text-sm text-muted-foreground">
                      Didn't receive the code?{" "}
                      <button
                        type="button"
                        onClick={handleResendOtp}
                        disabled={secondsLeft > 0 || isLoading}
                        className="font-medium text-primary hover:underline disabled:text-muted-foreground disabled:no-underline"
                      >
                        {secondsLeft > 0
                          ? `Resend in ${secondsLeft}s`
                          : "Resend code"}
                      </button>
                    </div>
                  </form>
                </Form>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <DialogFooter className="flex flex-col-reverse sm:flex-row sm:justify-between sm:space-x-2">
          <Button
            variant="outline"
            onClick={onClose}
            disabled={isLoading || state === "VERIFIED"}
          >
            Cancel
          </Button>
          
          {state === "PHONE_ENTRY" && (
            <Button 
              type="submit"
              disabled={isLoading || !phoneForm.formState.isValid}
              onClick={phoneForm.handleSubmit(onPhoneSubmit)}
            >
              {isLoading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Sending...
                </>
              ) : (
                "Send Code"
              )}
            </Button>
          )}
          
          {state === "OTP_ENTRY" && (
            <Button 
              type="submit"
              disabled={isLoading || !otpForm.formState.isValid}
              onClick={otpForm.handleSubmit(onOtpSubmit)}
            >
              {isLoading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Verifying...
                </>
              ) : (
                "Verify"
              )}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
} 