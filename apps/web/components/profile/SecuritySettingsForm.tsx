'use client';

import { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { toast } from "@/components/ui/use-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Loader2, Shield, Key, LogOut } from 'lucide-react';
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import Link from 'next/link';
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

// Define form schema
const passwordSchema = z.object({
  currentPassword: z.string().min(1, { message: "Current password is required." }),
  newPassword: z.string().min(8, { message: "Password must be at least 8 characters." })
    .regex(/[a-z]/, { message: "Password must contain at least one lowercase letter." })
    .regex(/[A-Z]/, { message: "Password must contain at least one uppercase letter." })
    .regex(/[0-9]/, { message: "Password must contain at least one number." })
    .regex(/[^a-zA-Z0-9]/, { message: "Password must contain at least one special character." }),
  confirmPassword: z.string(),
}).refine(data => data.newPassword === data.confirmPassword, {
  message: "Passwords do not match.",
  path: ["confirmPassword"],
});

const securitySettingsSchema = z.object({
  sessionTimeout: z.enum(["15m", "30m", "1h", "6h", "12h", "24h"]),
  loginNotifications: z.boolean(),
  suspiciousActivityAlerts: z.boolean(),
});

type PasswordValues = z.infer<typeof passwordSchema>;
type SecuritySettingsValues = z.infer<typeof securitySettingsSchema>;

/**
 * SecuritySettingsForm component handles security-related settings for the user,
 * including password management, two-factor authentication, and session management.
 */
export function SecuritySettingsForm() {
  const [isPasswordLoading, setIsPasswordLoading] = useState(false);
  const [isSettingsLoading, setIsSettingsLoading] = useState(false);
  const [twoFactorEnabled, setTwoFactorEnabled] = useState(false);
  const [isLoading2FA, setIsLoading2FA] = useState(true);

  // Initialize password form
  const passwordForm = useForm<PasswordValues>({
    resolver: zodResolver(passwordSchema),
    defaultValues: {
      currentPassword: "",
      newPassword: "",
      confirmPassword: "",
    },
  });

  // Initialize security settings form
  const settingsForm = useForm<SecuritySettingsValues>({
    resolver: zodResolver(securitySettingsSchema),
    defaultValues: {
      sessionTimeout: "1h",
      loginNotifications: true,
      suspiciousActivityAlerts: true,
    },
  });

  // Load 2FA status
  useEffect(() => {
    async function load2FAStatus() {
      try {
        const response = await fetch('/api/auth/2fa/status');
        if (response.ok) {
          const data = await response.json();
          setTwoFactorEnabled(data.twoFactorEnabled);
        }
      } catch (error) {
        console.error('Error fetching 2FA status:', error);
      } finally {
        setIsLoading2FA(false);
      }
    }

    // Load security settings
    async function loadSecuritySettings() {
      try {
        setIsSettingsLoading(true);
        const response = await fetch('/api/user/security-settings');
        if (response.ok) {
          const data = await response.json();
          settingsForm.reset({
            sessionTimeout: data.sessionTimeout || "1h",
            loginNotifications: data.loginNotifications ?? true,
            suspiciousActivityAlerts: data.suspiciousActivityAlerts ?? true,
          });
        }
      } catch (error) {
        console.error('Error fetching security settings:', error);
      } finally {
        setIsSettingsLoading(false);
      }
    }

    load2FAStatus();
    loadSecuritySettings();
  }, [settingsForm]);

  // Handle password form submission
  async function onPasswordSubmit(values: PasswordValues) {
    try {
      setIsPasswordLoading(true);
      
      // Call API to update password
      const response = await fetch('/api/user/password', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          currentPassword: values.currentPassword,
          newPassword: values.newPassword,
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to update password');
      }

      // Clear form
      passwordForm.reset();

      toast({
        title: "Password Updated",
        description: "Your password has been changed successfully.",
      });
    } catch (error) {
      console.error('Error updating password:', error);
      toast({
        title: "Password Update Failed",
        description: "Please check your current password and try again.",
        variant: "destructive",
      });
    } finally {
      setIsPasswordLoading(false);
    }
  }

  // Handle security settings form submission
  async function onSecuritySettingsSubmit(values: SecuritySettingsValues) {
    try {
      setIsSettingsLoading(true);
      
      // Call API to update security settings
      const response = await fetch('/api/user/security-settings', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(values),
      });

      if (!response.ok) {
        throw new Error('Failed to update security settings');
      }

      toast({
        title: "Security Settings Updated",
        description: "Your security preferences have been saved.",
      });
    } catch (error) {
      console.error('Error updating security settings:', error);
      toast({
        title: "Update Failed",
        description: "We couldn't update your security settings. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsSettingsLoading(false);
    }
  }

  return (
    <div className="space-y-8">
      {/* Two-Factor Authentication Section */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <Shield className="mr-2 h-5 w-5 text-primary" />
            Two-Factor Authentication
          </CardTitle>
          <CardDescription>
            Add an extra layer of security to your account by requiring a verification code.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading2FA ? (
            <div className="flex items-center justify-center p-4">
              <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
            </div>
          ) : (
            <>
              {twoFactorEnabled ? (
                <Alert className="bg-green-50 border-green-200">
                  <Shield className="h-4 w-4 text-green-600" />
                  <AlertTitle className="text-green-800">Enabled</AlertTitle>
                  <AlertDescription className="text-green-700">
                    Two-factor authentication is currently enabled for your account.
                  </AlertDescription>
                </Alert>
              ) : (
                <Alert variant="destructive" className="bg-red-50 border-red-200">
                  <Shield className="h-4 w-4 text-red-600" />
                  <AlertTitle className="text-red-800">Not Enabled</AlertTitle>
                  <AlertDescription className="text-red-700">
                    Protect your account by enabling two-factor authentication.
                  </AlertDescription>
                </Alert>
              )}
            </>
          )}
        </CardContent>
        <CardFooter>
          <Link href="/security/two-factor" className="w-full">
            <Button className="w-full" variant={twoFactorEnabled ? "outline" : "default"}>
              {twoFactorEnabled ? "Manage 2FA Settings" : "Set Up Two-Factor Authentication"}
            </Button>
          </Link>
        </CardFooter>
      </Card>

      {/* Password Update Section */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <Key className="mr-2 h-5 w-5 text-primary" />
            Change Password
          </CardTitle>
          <CardDescription>
            Update your password regularly to keep your account secure.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Form {...passwordForm}>
            <form onSubmit={passwordForm.handleSubmit(onPasswordSubmit)} className="space-y-4">
              <FormField
                control={passwordForm.control}
                name="currentPassword"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Current Password</FormLabel>
                    <FormControl>
                      <Input type="password" placeholder="••••••••" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={passwordForm.control}
                name="newPassword"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>New Password</FormLabel>
                    <FormControl>
                      <Input type="password" placeholder="••••••••" {...field} />
                    </FormControl>
                    <FormDescription>
                      Password must be at least 8 characters and include uppercase, lowercase, 
                      numbers, and special characters.
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={passwordForm.control}
                name="confirmPassword"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Confirm New Password</FormLabel>
                    <FormControl>
                      <Input type="password" placeholder="••••••••" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <Button type="submit" disabled={isPasswordLoading}>
                {isPasswordLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Update Password
              </Button>
            </form>
          </Form>
        </CardContent>
      </Card>

      {/* Security Settings Section */}
      <Card>
        <CardHeader>
          <CardTitle>Security Preferences</CardTitle>
          <CardDescription>
            Manage your security notifications and session settings.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Form {...settingsForm}>
            <form onSubmit={settingsForm.handleSubmit(onSecuritySettingsSubmit)} className="space-y-6">
              <FormField
                control={settingsForm.control}
                name="sessionTimeout"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Session Timeout</FormLabel>
                    <Select 
                      onValueChange={field.onChange} 
                      defaultValue={field.value}
                      disabled={isSettingsLoading}
                    >
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select a timeout period" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="15m">15 minutes</SelectItem>
                        <SelectItem value="30m">30 minutes</SelectItem>
                        <SelectItem value="1h">1 hour</SelectItem>
                        <SelectItem value="6h">6 hours</SelectItem>
                        <SelectItem value="12h">12 hours</SelectItem>
                        <SelectItem value="24h">24 hours</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormDescription>
                      Your session will automatically expire after this period of inactivity.
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={settingsForm.control}
                name="loginNotifications"
                render={({ field }) => (
                  <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                    <div className="space-y-0.5">
                      <FormLabel className="text-base">Login Notifications</FormLabel>
                      <FormDescription>
                        Receive notifications when someone logs into your account.
                      </FormDescription>
                    </div>
                    <FormControl>
                      <Switch
                        checked={field.value}
                        onCheckedChange={field.onChange}
                        disabled={isSettingsLoading}
                      />
                    </FormControl>
                  </FormItem>
                )}
              />

              <FormField
                control={settingsForm.control}
                name="suspiciousActivityAlerts"
                render={({ field }) => (
                  <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                    <div className="space-y-0.5">
                      <FormLabel className="text-base">Suspicious Activity Alerts</FormLabel>
                      <FormDescription>
                        Get notified about unusual account activity.
                      </FormDescription>
                    </div>
                    <FormControl>
                      <Switch
                        checked={field.value}
                        onCheckedChange={field.onChange}
                        disabled={isSettingsLoading}
                      />
                    </FormControl>
                  </FormItem>
                )}
              />

              <Button type="submit" disabled={isSettingsLoading}>
                {isSettingsLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Save Security Preferences
              </Button>
            </form>
          </Form>
        </CardContent>
      </Card>

      {/* Active Sessions Section */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <LogOut className="mr-2 h-5 w-5 text-primary" />
            Active Sessions
          </CardTitle>
          <CardDescription>
            View and manage your active sessions across devices.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <p className="text-sm text-muted-foreground">
              For security reasons, you can review your active sessions and sign out from any devices you no longer use.
            </p>
            <Link href="/security/sessions">
              <Button variant="outline">Manage Active Sessions</Button>
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );
} 