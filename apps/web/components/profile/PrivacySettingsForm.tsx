'use client';

import { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { toast } from "@/components/ui/use-toast";
import { Button } from "@/components/ui/button";
import { Loader2, Eye, EyeOff, Lock, UserMinus, AlertTriangle, Users } from 'lucide-react';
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
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Separator } from "@/components/ui/separator";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

// Define form schema
const privacySchema = z.object({
  profileVisibility: z.enum(['public', 'private', 'contacts']),
  activityTracking: z.object({
    allowAnalytics: z.boolean(),
    allowProfiling: z.boolean(),
    allowTargetedAds: z.boolean(),
    allowCookies: z.boolean(),
  }),
  dataSharing: z.object({
    shareWithPartners: z.boolean(),
    shareForResearch: z.boolean(),
    shareTransactionHistory: z.boolean(),
  }),
  dataRetention: z.enum(['delete_after_1_year', 'delete_after_3_years', 'retain_indefinitely']),
  downloadData: z.boolean().optional(),
  deleteAccount: z.boolean().optional(),
});

type PrivacyValues = z.infer<typeof privacySchema>;

/**
 * PrivacySettingsForm component allows users to manage their privacy settings
 * including profile visibility, data sharing, and account deletion options.
 */
export function PrivacySettingsForm() {
  const [isLoading, setIsLoading] = useState(false);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);

  // Initialize form
  const form = useForm<PrivacyValues>({
    resolver: zodResolver(privacySchema),
    defaultValues: {
      profileVisibility: 'private',
      activityTracking: {
        allowAnalytics: true,
        allowProfiling: false,
        allowTargetedAds: false,
        allowCookies: true,
      },
      dataSharing: {
        shareWithPartners: false,
        shareForResearch: true,
        shareTransactionHistory: false,
      },
      dataRetention: 'delete_after_3_years',
    },
  });

  // Load user privacy settings
  useEffect(() => {
    async function loadPrivacySettings() {
      try {
        setIsLoading(true);
        const response = await fetch('/api/user/privacy-settings');
        
        if (response.ok) {
          const data = await response.json();
          // Update form with fetched data
          form.reset(data);
        }
      } catch (error) {
        console.error('Error fetching privacy settings:', error);
      } finally {
        setIsLoading(false);
      }
    }

    loadPrivacySettings();
  }, [form]);

  // Handle form submission
  async function onSubmit(values: PrivacyValues) {
    try {
      setIsLoading(true);
      
      // Call API to update privacy settings
      const response = await fetch('/api/user/privacy-settings', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(values),
      });

      if (!response.ok) {
        throw new Error('Failed to update privacy settings');
      }

      toast({
        title: "Privacy Settings Updated",
        description: "Your privacy preferences have been saved successfully.",
      });
    } catch (error) {
      console.error('Error updating privacy settings:', error);
      toast({
        title: "Update Failed",
        description: "We couldn't update your privacy settings. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  }

  // Handle data download request
  async function handleDataDownload() {
    try {
      setIsLoading(true);
      
      // Call API to request data download
      const response = await fetch('/api/user/data-export', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) {
        throw new Error('Failed to request data export');
      }

      const data = await response.json();

      toast({
        title: "Data Export Requested",
        description: "We'll process your request and email you when your data is ready to download.",
      });
    } catch (error) {
      console.error('Error requesting data export:', error);
      toast({
        title: "Request Failed",
        description: "We couldn't process your data export request. Please try again later.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  }

  // Handle account deletion request
  async function handleAccountDeletion() {
    try {
      setIsLoading(true);
      
      // Call API to request account deletion
      const response = await fetch('/api/user/account', {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) {
        throw new Error('Failed to request account deletion');
      }

      toast({
        title: "Account Deletion Requested",
        description: "Your account deletion request has been submitted. You'll receive an email with further instructions.",
      });
      
      setShowDeleteDialog(false);
    } catch (error) {
      console.error('Error requesting account deletion:', error);
      toast({
        title: "Request Failed",
        description: "We couldn't process your account deletion request. Please contact support.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
        {/* Profile Visibility */}
        <div className="space-y-4">
          <div>
            <h3 className="text-lg font-medium">Profile Visibility</h3>
            <p className="text-sm text-muted-foreground">
              Control who can see your profile information.
            </p>
          </div>
          
          <FormField
            control={form.control}
            name="profileVisibility"
            render={({ field }) => (
              <FormItem className="space-y-3">
                <FormControl>
                  <RadioGroup
                    onValueChange={field.onChange}
                    defaultValue={field.value}
                    className="space-y-3"
                    disabled={isLoading}
                  >
                    <FormItem className="flex items-center space-x-3 space-y-0">
                      <FormControl>
                        <RadioGroupItem value="public" />
                      </FormControl>
                      <div className="flex items-center space-x-2">
                        <Eye className="h-4 w-4" />
                        <FormLabel className="font-normal">
                          Public - Anyone can view your profile
                        </FormLabel>
                      </div>
                    </FormItem>
                    <FormItem className="flex items-center space-x-3 space-y-0">
                      <FormControl>
                        <RadioGroupItem value="contacts" />
                      </FormControl>
                      <div className="flex items-center space-x-2">
                        <Users className="h-4 w-4" />
                        <FormLabel className="font-normal">
                          Contacts Only - Only your contacts can view your profile
                        </FormLabel>
                      </div>
                    </FormItem>
                    <FormItem className="flex items-center space-x-3 space-y-0">
                      <FormControl>
                        <RadioGroupItem value="private" />
                      </FormControl>
                      <div className="flex items-center space-x-2">
                        <EyeOff className="h-4 w-4" />
                        <FormLabel className="font-normal">
                          Private - Your profile is not visible to others
                        </FormLabel>
                      </div>
                    </FormItem>
                  </RadioGroup>
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        <Separator />

        {/* Activity Tracking */}
        <div className="space-y-4">
          <div>
            <h3 className="text-lg font-medium">Activity Tracking</h3>
            <p className="text-sm text-muted-foreground">
              Control how your activity is tracked and used.
            </p>
          </div>
          
          <div className="space-y-4">
            <FormField
              control={form.control}
              name="activityTracking.allowAnalytics"
              render={({ field }) => (
                <FormItem className="flex flex-row items-center justify-between space-y-0 rounded-lg border p-4">
                  <div className="space-y-0.5">
                    <FormLabel className="text-base">
                      Usage Analytics
                    </FormLabel>
                    <FormDescription>
                      Allow us to collect anonymous usage data to improve our platform.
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

            <FormField
              control={form.control}
              name="activityTracking.allowProfiling"
              render={({ field }) => (
                <FormItem className="flex flex-row items-center justify-between space-y-0 rounded-lg border p-4">
                  <div className="space-y-0.5">
                    <FormLabel className="text-base">
                      User Profiling
                    </FormLabel>
                    <FormDescription>
                      Allow us to build a profile based on your activity to personalize your experience.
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

            <FormField
              control={form.control}
              name="activityTracking.allowTargetedAds"
              render={({ field }) => (
                <FormItem className="flex flex-row items-center justify-between space-y-0 rounded-lg border p-4">
                  <div className="space-y-0.5">
                    <FormLabel className="text-base">
                      Personalized Ads
                    </FormLabel>
                    <FormDescription>
                      Allow us to show you personalized advertisements based on your interests.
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

            <FormField
              control={form.control}
              name="activityTracking.allowCookies"
              render={({ field }) => (
                <FormItem className="flex flex-row items-center justify-between space-y-0 rounded-lg border p-4">
                  <div className="space-y-0.5">
                    <FormLabel className="text-base">
                      Cookies
                    </FormLabel>
                    <FormDescription>
                      Allow us to use cookies to improve your browsing experience.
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
          </div>
        </div>

        <Separator />

        {/* Data Sharing */}
        <div className="space-y-4">
          <div>
            <h3 className="text-lg font-medium">Data Sharing</h3>
            <p className="text-sm text-muted-foreground">
              Control how your data is shared with third parties.
            </p>
          </div>
          
          <div className="space-y-4">
            <FormField
              control={form.control}
              name="dataSharing.shareWithPartners"
              render={({ field }) => (
                <FormItem className="flex flex-row items-center justify-between space-y-0 rounded-lg border p-4">
                  <div className="space-y-0.5">
                    <FormLabel className="text-base">
                      Share with Partners
                    </FormLabel>
                    <FormDescription>
                      Allow us to share your data with our trusted partners.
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

            <FormField
              control={form.control}
              name="dataSharing.shareForResearch"
              render={({ field }) => (
                <FormItem className="flex flex-row items-center justify-between space-y-0 rounded-lg border p-4">
                  <div className="space-y-0.5">
                    <FormLabel className="text-base">
                      Share for Research
                    </FormLabel>
                    <FormDescription>
                      Allow us to use your anonymized data for research purposes.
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

            <FormField
              control={form.control}
              name="dataSharing.shareTransactionHistory"
              render={({ field }) => (
                <FormItem className="flex flex-row items-center justify-between space-y-0 rounded-lg border p-4">
                  <div className="space-y-0.5">
                    <FormLabel className="text-base">
                      Share Transaction History
                    </FormLabel>
                    <FormDescription>
                      Allow us to share your transaction history with financial institutions.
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
          </div>
        </div>

        <Separator />

        {/* Data Retention */}
        <div className="space-y-4">
          <div>
            <h3 className="text-lg font-medium">Data Retention</h3>
            <p className="text-sm text-muted-foreground">
              Control how long we keep your data.
            </p>
          </div>
          
          <FormField
            control={form.control}
            name="dataRetention"
            render={({ field }) => (
              <FormItem className="space-y-3">
                <FormControl>
                  <RadioGroup
                    onValueChange={field.onChange}
                    defaultValue={field.value}
                    className="space-y-3"
                    disabled={isLoading}
                  >
                    <FormItem className="flex items-center space-x-3 space-y-0">
                      <FormControl>
                        <RadioGroupItem value="delete_after_1_year" />
                      </FormControl>
                      <FormLabel className="font-normal">
                        Delete data after 1 year of inactivity
                      </FormLabel>
                    </FormItem>
                    <FormItem className="flex items-center space-x-3 space-y-0">
                      <FormControl>
                        <RadioGroupItem value="delete_after_3_years" />
                      </FormControl>
                      <FormLabel className="font-normal">
                        Delete data after 3 years of inactivity
                      </FormLabel>
                    </FormItem>
                    <FormItem className="flex items-center space-x-3 space-y-0">
                      <FormControl>
                        <RadioGroupItem value="retain_indefinitely" />
                      </FormControl>
                      <FormLabel className="font-normal">
                        Retain data indefinitely (until account deletion)
                      </FormLabel>
                    </FormItem>
                  </RadioGroup>
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        <Separator />

        {/* Data Export & Account Deletion */}
        <div className="space-y-4">
          <div>
            <h3 className="text-lg font-medium">Your Data</h3>
            <p className="text-sm text-muted-foreground">
              Export or delete your account and all associated data.
            </p>
          </div>
          
          <div className="space-y-4">
            <div className="flex flex-row items-center justify-between rounded-lg border p-4">
              <div className="space-y-0.5">
                <h4 className="text-base font-medium">Download Your Data</h4>
                <p className="text-sm text-muted-foreground">
                  Get a copy of all your personal data that we have stored.
                </p>
              </div>
              <Button 
                variant="outline" 
                type="button" 
                onClick={handleDataDownload}
                disabled={isLoading}
              >
                {isLoading ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                  <Lock className="mr-2 h-4 w-4" />
                )}
                Export Data
              </Button>
            </div>

            <AlertDialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
              <AlertDialogTrigger asChild>
                <div className="flex flex-row items-center justify-between rounded-lg border border-destructive p-4">
                  <div className="space-y-0.5">
                    <h4 className="text-base font-medium">Delete Your Account</h4>
                    <p className="text-sm text-muted-foreground">
                      Permanently delete your account and all associated data.
                    </p>
                  </div>
                  <Button 
                    variant="destructive" 
                    type="button"
                    disabled={isLoading}
                  >
                    <UserMinus className="mr-2 h-4 w-4" />
                    Delete Account
                  </Button>
                </div>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
                  <AlertDialogDescription>
                    This action cannot be undone. This will permanently delete your account
                    and remove all your data from our servers.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                  <AlertDialogAction onClick={handleAccountDeletion} className="bg-red-600 hover:bg-red-700">
                    {isLoading ? (
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    ) : (
                      <AlertTriangle className="mr-2 h-4 w-4" />
                    )}
                    Yes, delete my account
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </div>
        </div>

        <Button type="submit" disabled={isLoading} className="w-full">
          {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          Save Privacy Settings
        </Button>
      </form>
    </Form>
  );
} 