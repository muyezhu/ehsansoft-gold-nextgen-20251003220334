"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { motion, AnimatePresence } from "framer-motion";
import { Phone, ShieldCheck, Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";

// Define form validation schemas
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

// Define page states
type VerificationState = "PHONE_ENTRY" | "OTP_ENTRY" | "VERIFYING" | "SUCCESS";

export default function PhoneVerificationPage() {
  const router = useRouter();
  const [state, setState] = useState<VerificationState>("PHONE_ENTRY");
  const [phone, setPhone] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [secondsLeft, setSecondsLeft] = useState(0);

  // Form for entering phone number
  const phoneForm = useForm<z.infer<typeof phoneSchema>>({
    resolver: zodResolver(phoneSchema),
    defaultValues: {
      phoneNumber: "",
    },
  });

  // Form for entering OTP code
  const otpForm = useForm<z.infer<typeof otpSchema>>({
    resolver: zodResolver(otpSchema),
    defaultValues: {
      code: "",
    },
  });

  // Handle phone number submission
  const onPhoneSubmit = async (data: z.infer<typeof phoneSchema>) => {
    try {
      setIsLoading(true);
      setErrorMessage("");
      
      // Call backend API to send OTP
      const response = await fetch("/api/phone-verification/send-otp", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ phone_number: data.phoneNumber }),
      });
      
      const result = await response.json();
      
      if (response.ok && result.success) {
        // Store phone number and move to OTP entry state
        setPhone(data.phoneNumber);
        setState("OTP_ENTRY");
        
        // Setup countdown for resend
        setSecondsLeft(120); // 2 minutes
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
      } else {
        setErrorMessage(result.message || "Failed to send verification code");
        toast.error(result.message || "Failed to send verification code");
      }
    } catch (error) {
      console.error("Error sending OTP:", error);
      setErrorMessage("An unexpected error occurred. Please try again.");
      toast.error("An unexpected error occurred. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  // Handle OTP verification
  const onOtpSubmit = async (data: z.infer<typeof otpSchema>) => {
    try {
      setIsLoading(true);
      setErrorMessage("");
      
      // Call backend API to verify OTP
      const response = await fetch("/api/phone-verification/verify-otp", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ phone_number: phone, code: data.code }),
      });
      
      const result = await response.json();
      
      if (response.ok && result.success) {
        // Show success state
        setState("SUCCESS");
        toast.success("Phone number verified successfully");
        
        // Redirect after a short delay
        setTimeout(() => {
          router.push("/security");
        }, 2000);
      } else {
        setErrorMessage(result.message || "Invalid verification code");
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
    if (secondsLeft > 0) return;
    
    try {
      setIsLoading(true);
      setErrorMessage("");
      
      // Call backend API to resend OTP
      const response = await fetch("/api/phone-verification/send-otp", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ phone_number: phone }),
      });
      
      const result = await response.json();
      
      if (response.ok && result.success) {
        // Reset countdown
        setSecondsLeft(120);
        const countdown = setInterval(() => {
          setSecondsLeft((prev) => {
            if (prev <= 1) {
              clearInterval(countdown);
              return 0;
            }
            return prev - 1;
          });
        }, 1000);
        
        toast.success("Verification code resent");
      } else {
        setErrorMessage(result.message || "Failed to resend verification code");
        toast.error(result.message || "Failed to resend verification code");
      }
    } catch (error) {
      console.error("Error resending OTP:", error);
      setErrorMessage("An unexpected error occurred. Please try again.");
      toast.error("An unexpected error occurred. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="container max-w-md py-10">
      <AnimatePresence mode="wait">
        {state === "PHONE_ENTRY" && (
          <motion.div
            key="phone-entry"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            transition={{ duration: 0.3 }}
          >
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Phone className="h-5 w-5 text-primary" />
                  Phone Verification
                </CardTitle>
                <CardDescription>
                  Add a phone number to enhance your account security
                </CardDescription>
              </CardHeader>
              <CardContent>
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
                            Enter your phone number in international format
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
                    <Button type="submit" className="w-full" disabled={isLoading}>
                      {isLoading ? (
                        <>
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                          Sending...
                        </>
                      ) : (
                        "Send Verification Code"
                      )}
                    </Button>
                  </form>
                </Form>
              </CardContent>
            </Card>
          </motion.div>
        )}

        {state === "OTP_ENTRY" && (
          <motion.div
            key="otp-entry"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            transition={{ duration: 0.3 }}
          >
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <ShieldCheck className="h-5 w-5 text-primary" />
                  Enter Verification Code
                </CardTitle>
                <CardDescription>
                  A 6-digit code has been sent to {phone}
                </CardDescription>
              </CardHeader>
              <CardContent>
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
                            Enter the 6-digit code sent to your phone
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
                    <Button type="submit" className="w-full" disabled={isLoading}>
                      {isLoading ? (
                        <>
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                          Verifying...
                        </>
                      ) : (
                        "Verify Code"
                      )}
                    </Button>
                  </form>
                </Form>
              </CardContent>
              <CardFooter className="flex justify-between">
                <Button
                  variant="ghost"
                  onClick={() => setState("PHONE_ENTRY")}
                  disabled={isLoading}
                >
                  Change Phone Number
                </Button>
                <Button
                  variant="link"
                  onClick={handleResendOtp}
                  disabled={isLoading || secondsLeft > 0}
                >
                  {secondsLeft > 0
                    ? `Resend in ${secondsLeft}s`
                    : "Resend Code"}
                </Button>
              </CardFooter>
            </Card>
          </motion.div>
        )}

        {state === "SUCCESS" && (
          <motion.div
            key="success"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            transition={{ duration: 0.3 }}
          >
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-primary">
                  <ShieldCheck className="h-6 w-6" />
                  Verification Successful
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex flex-col items-center justify-center py-6">
                  <div className="rounded-full bg-primary/10 p-3">
                    <ShieldCheck className="h-10 w-10 text-primary" />
                  </div>
                  <h3 className="mt-4 text-xl font-semibold">Phone Verified</h3>
                  <p className="mt-2 text-center text-muted-foreground">
                    Your phone number has been successfully verified and added to your account.
                  </p>
                </div>
              </CardContent>
              <CardFooter>
                <Button className="w-full" onClick={() => router.push("/security")}>
                  Return to Security Settings
                </Button>
              </CardFooter>
            </Card>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
} 