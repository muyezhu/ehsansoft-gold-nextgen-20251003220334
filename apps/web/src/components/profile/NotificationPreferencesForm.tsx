'use client';

import { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { toast } from "@/components/ui/use-toast";
import { Button } from "@/components/ui/button";
import { Loader2, Bell, Mail, MessageSquare, AlertTriangle, DollarSign, Smartphone } from 'lucide-react';
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Switch } from "@/components/ui/switch";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Separator } from "@/components/ui/separator";
import { Checkbox } from "@/components/ui/checkbox";

// Define form schema
const notificationsSchema = z.object({
  channels: z.object({
    email: z.boolean(),
    push: z.boolean(),
    sms: z.boolean(),
  }),
  types: z.object({
    security: z.boolean(),
    transactions: z.boolean(),
    marketing: z.boolean(),
    priceAlerts: z.boolean(),
    productUpdates: z.boolean(),
    accountActivity: z.boolean(),
  }),
  emailNotifications: z.object({
    dailySummary: z.boolean(),
    weeklyDigest: z.boolean(),
    promotions: z.boolean(),
    securityAlerts: z.boolean(),
    priceMovements: z.boolean(),
    transactionReceipts: z.boolean(),
  }),
  pushNotifications: z.object({
    priceAlerts: z.boolean(),
    orderUpdates: z.boolean(),
    securityAlerts: z.boolean(),
    newsAlerts: z.boolean(),
    marketUpdates: z.boolean(),
  }),
  smsNotifications: z.object({
    securityVerification: z.boolean(),
    orderConfirmations: z.boolean(),
    importantAlerts: z.boolean(),
  }),
  quietHours: z.object({
    enabled: z.boolean(),
    startTime: z.string(),
    endTime: z.string(),
    exemptSecurityAlerts: z.boolean(),
  }),
});

type NotificationValues = z.infer<typeof notificationsSchema>;

/**
 * NotificationPreferencesForm component allows users to manage their notification
 * preferences across multiple channels and notification types.
 */
export function NotificationPreferencesForm() {
  const [isLoading, setIsLoading] = useState(false);

  // Initialize form
  const form = useForm<NotificationValues>({
    resolver: zodResolver(notificationsSchema),
    defaultValues: {
      channels: {
        email: true,
        push: true,
        sms: false,
      },
      types: {
        security: true,
        transactions: true,
        marketing: false,
        priceAlerts: true,
        productUpdates: true,
        accountActivity: true,
      },
      emailNotifications: {
        dailySummary: false,
        weeklyDigest: true,
        promotions: false,
        securityAlerts: true,
        priceMovements: true,
        transactionReceipts: true,
      },
      pushNotifications: {
        priceAlerts: true,
        orderUpdates: true,
        securityAlerts: true,
        newsAlerts: false,
        marketUpdates: true,
      },
      smsNotifications: {
        securityVerification: true,
        orderConfirmations: false,
        importantAlerts: true,
      },
      quietHours: {
        enabled: false,
        startTime: "22:00",
        endTime: "07:00",
        exemptSecurityAlerts: true,
      },
    },
  });

  // Load user notification preferences
  useEffect(() => {
    async function loadNotificationPreferences() {
      try {
        setIsLoading(true);
        const response = await fetch('/api/user/notification-preferences');
        
        if (response.ok) {
          const data = await response.json();
          // Update form with fetched data
          form.reset(data);
        }
      } catch (error) {
        console.error('Error fetching notification preferences:', error);
      } finally {
        setIsLoading(false);
      }
    }

    loadNotificationPreferences();
  }, [form]);

  // Handle form submission
  async function onSubmit(values: NotificationValues) {
    try {
      setIsLoading(true);
      
      // Call API to update notification preferences
      const response = await fetch('/api/user/notification-preferences', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(values),
      });

      if (!response.ok) {
        throw new Error('Failed to update notification preferences');
      }

      toast({
        title: "Notification Preferences Updated",
        description: "Your notification settings have been saved successfully.",
      });
    } catch (error) {
      console.error('Error updating notification preferences:', error);
      toast({
        title: "Update Failed",
        description: "We couldn't update your notification preferences. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  }

  // Get form values
  const watchChannels = form.watch('channels');

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
        {/* Notification Channels */}
        <div className="space-y-4">
          <div>
            <h3 className="text-lg font-medium">Notification Channels</h3>
            <p className="text-sm text-muted-foreground">
              Choose how you want to receive notifications.
            </p>
          </div>
          
          <div className="grid gap-4">
            <FormField
              control={form.control}
              name="channels.email"
              render={({ field }) => (
                <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                  <div className="flex items-center space-x-3">
                    <Mail className="h-5 w-5 text-primary" />
                    <div className="space-y-0.5">
                      <FormLabel className="text-base">Email Notifications</FormLabel>
                      <FormDescription>
                        Receive notifications via email.
                      </FormDescription>
                    </div>
                  </div>
                  <FormControl>
                    <Switch
                      checked={field.value}
                      onCheckedChange={field.onChange}
                      disabled={isLoading}
                    />
                  </FormControl>
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="channels.push"
              render={({ field }) => (
                <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                  <div className="flex items-center space-x-3">
                    <Smartphone className="h-5 w-5 text-primary" />
                    <div className="space-y-0.5">
                      <FormLabel className="text-base">Push Notifications</FormLabel>
                      <FormDescription>
                        Receive notifications on your devices.
                      </FormDescription>
                    </div>
                  </div>
                  <FormControl>
                    <Switch
                      checked={field.value}
                      onCheckedChange={field.onChange}
                      disabled={isLoading}
                    />
                  </FormControl>
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="channels.sms"
              render={({ field }) => (
                <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                  <div className="flex items-center space-x-3">
                    <MessageSquare className="h-5 w-5 text-primary" />
                    <div className="space-y-0.5">
                      <FormLabel className="text-base">SMS Notifications</FormLabel>
                      <FormDescription>
                        Receive critical notifications via SMS.
                      </FormDescription>
                    </div>
                  </div>
                  <FormControl>
                    <Switch
                      checked={field.value}
                      onCheckedChange={field.onChange}
                      disabled={isLoading}
                    />
                  </FormControl>
                </FormItem>
              )}
            />
          </div>
        </div>

        <Separator />

        {/* Notification Types */}
        <div className="space-y-4">
          <div>
            <h3 className="text-lg font-medium">Notification Types</h3>
            <p className="text-sm text-muted-foreground">
              Select which types of notifications you want to receive.
            </p>
          </div>
          
          <div className="grid gap-4">
            <FormField
              control={form.control}
              name="types.security"
              render={({ field }) => (
                <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                  <div className="flex items-center space-x-3">
                    <AlertTriangle className="h-5 w-5 text-primary" />
                    <div className="space-y-0.5">
                      <FormLabel className="text-base">Security Alerts</FormLabel>
                      <FormDescription>
                        Get notified about security-related events.
                      </FormDescription>
                    </div>
                  </div>
                  <FormControl>
                    <Switch
                      checked={field.value}
                      onCheckedChange={field.onChange}
                      disabled={isLoading}
                    />
                  </FormControl>
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="types.transactions"
              render={({ field }) => (
                <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                  <div className="flex items-center space-x-3">
                    <DollarSign className="h-5 w-5 text-primary" />
                    <div className="space-y-0.5">
                      <FormLabel className="text-base">Transaction Updates</FormLabel>
                      <FormDescription>
                        Get notified about your transactions and orders.
                      </FormDescription>
                    </div>
                  </div>
                  <FormControl>
                    <Switch
                      checked={field.value}
                      onCheckedChange={field.onChange}
                      disabled={isLoading}
                    />
                  </FormControl>
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="types.priceAlerts"
              render={({ field }) => (
                <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                  <div className="flex items-center space-x-3">
                    <Bell className="h-5 w-5 text-primary" />
                    <div className="space-y-0.5">
                      <FormLabel className="text-base">Price Alerts</FormLabel>
                      <FormDescription>
                        Get notified when prices reach your target levels.
                      </FormDescription>
                    </div>
                  </div>
                  <FormControl>
                    <Switch
                      checked={field.value}
                      onCheckedChange={field.onChange}
                      disabled={isLoading}
                    />
                  </FormControl>
                </FormItem>
              )}
            />
          </div>
        </div>

        <Separator />

        {/* Detailed Channel Settings */}
        <Accordion type="single" collapsible className="w-full">
          {/* Email Notification Settings */}
          <AccordionItem value="email-settings" disabled={!watchChannels.email}>
            <AccordionTrigger className="font-medium">
              <div className="flex items-center">
                <Mail className="mr-2 h-5 w-5" />
                Email Notification Settings
              </div>
            </AccordionTrigger>
            <AccordionContent>
              <div className="space-y-4 pt-4">
                {Object.entries({
                  'emailNotifications.dailySummary': 'Daily Account Summary',
                  'emailNotifications.weeklyDigest': 'Weekly Performance Digest',
                  'emailNotifications.promotions': 'Promotions and Offers',
                  'emailNotifications.securityAlerts': 'Security Alerts',
                  'emailNotifications.priceMovements': 'Price Movement Alerts',
                  'emailNotifications.transactionReceipts': 'Transaction Receipts',
                }).map(([name, label]) => (
                  <FormField
                    key={name}
                    control={form.control}
                    name={name as any}
                    render={({ field }) => (
                      <FormItem className="flex flex-row items-start space-x-3 space-y-0">
                        <FormControl>
                          <Checkbox
                            checked={field.value}
                            onCheckedChange={field.onChange}
                            disabled={isLoading}
                          />
                        </FormControl>
                        <div className="space-y-1 leading-none">
                          <FormLabel className="text-sm">
                            {label}
                          </FormLabel>
                        </div>
                      </FormItem>
                    )}
                  />
                ))}
              </div>
            </AccordionContent>
          </AccordionItem>

          {/* Push Notification Settings */}
          <AccordionItem value="push-settings" disabled={!watchChannels.push}>
            <AccordionTrigger className="font-medium">
              <div className="flex items-center">
                <Smartphone className="mr-2 h-5 w-5" />
                Push Notification Settings
              </div>
            </AccordionTrigger>
            <AccordionContent>
              <div className="space-y-4 pt-4">
                {Object.entries({
                  'pushNotifications.priceAlerts': 'Price Alerts',
                  'pushNotifications.orderUpdates': 'Order Status Updates',
                  'pushNotifications.securityAlerts': 'Security Alerts',
                  'pushNotifications.newsAlerts': 'News Alerts',
                  'pushNotifications.marketUpdates': 'Market Updates',
                }).map(([name, label]) => (
                  <FormField
                    key={name}
                    control={form.control}
                    name={name as any}
                    render={({ field }) => (
                      <FormItem className="flex flex-row items-start space-x-3 space-y-0">
                        <FormControl>
                          <Checkbox
                            checked={field.value}
                            onCheckedChange={field.onChange}
                            disabled={isLoading}
                          />
                        </FormControl>
                        <div className="space-y-1 leading-none">
                          <FormLabel className="text-sm">
                            {label}
                          </FormLabel>
                        </div>
                      </FormItem>
                    )}
                  />
                ))}
              </div>
            </AccordionContent>
          </AccordionItem>

          {/* SMS Notification Settings */}
          <AccordionItem value="sms-settings" disabled={!watchChannels.sms}>
            <AccordionTrigger className="font-medium">
              <div className="flex items-center">
                <MessageSquare className="mr-2 h-5 w-5" />
                SMS Notification Settings
              </div>
            </AccordionTrigger>
            <AccordionContent>
              <div className="space-y-4 pt-4">
                {Object.entries({
                  'smsNotifications.securityVerification': 'Security Verification Codes',
                  'smsNotifications.orderConfirmations': 'Order Confirmations',
                  'smsNotifications.importantAlerts': 'Important Account Alerts',
                }).map(([name, label]) => (
                  <FormField
                    key={name}
                    control={form.control}
                    name={name as any}
                    render={({ field }) => (
                      <FormItem className="flex flex-row items-start space-x-3 space-y-0">
                        <FormControl>
                          <Checkbox
                            checked={field.value}
                            onCheckedChange={field.onChange}
                            disabled={isLoading}
                          />
                        </FormControl>
                        <div className="space-y-1 leading-none">
                          <FormLabel className="text-sm">
                            {label}
                          </FormLabel>
                        </div>
                      </FormItem>
                    )}
                  />
                ))}
              </div>
            </AccordionContent>
          </AccordionItem>

          {/* Quiet Hours Settings */}
          <AccordionItem value="quiet-hours">
            <AccordionTrigger className="font-medium">
              <div className="flex items-center">
                <Bell className="mr-2 h-5 w-5" />
                Quiet Hours
              </div>
            </AccordionTrigger>
            <AccordionContent>
              <div className="space-y-4 pt-4">
                <FormField
                  control={form.control}
                  name="quietHours.enabled"
                  render={({ field }) => (
                    <FormItem className="flex flex-row items-center justify-between space-y-0">
                      <div className="space-y-0.5">
                        <FormLabel className="text-base">Enable Quiet Hours</FormLabel>
                        <FormDescription>
                          Pause non-critical notifications during specified hours.
                        </FormDescription>
                      </div>
                      <FormControl>
                        <Switch
                          checked={field.value}
                          onCheckedChange={field.onChange}
                          disabled={isLoading}
                        />
                      </FormControl>
                    </FormItem>
                  )}
                />

                <div className="grid grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="quietHours.startTime"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Start Time</FormLabel>
                        <FormControl>
                          <input
                            type="time"
                            className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                            {...field}
                            disabled={isLoading || !form.watch('quietHours.enabled')}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="quietHours.endTime"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>End Time</FormLabel>
                        <FormControl>
                          <input
                            type="time"
                            className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                            {...field}
                            disabled={isLoading || !form.watch('quietHours.enabled')}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <FormField
                  control={form.control}
                  name="quietHours.exemptSecurityAlerts"
                  render={({ field }) => (
                    <FormItem className="flex flex-row items-start space-x-3 space-y-0">
                      <FormControl>
                        <Checkbox
                          checked={field.value}
                          onCheckedChange={field.onChange}
                          disabled={isLoading || !form.watch('quietHours.enabled')}
                        />
                      </FormControl>
                      <div className="space-y-1 leading-none">
                        <FormLabel>
                          Allow security alerts during quiet hours
                        </FormLabel>
                        <FormDescription>
                          Critical security notifications will still be delivered.
                        </FormDescription>
                      </div>
                    </FormItem>
                  )}
                />
              </div>
            </AccordionContent>
          </AccordionItem>
        </Accordion>

        <Button type="submit" disabled={isLoading} className="w-full">
          {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          Save Notification Preferences
        </Button>
      </form>
    </Form>
  );
} 