'use client';

import { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { toast } from "@/components/ui/use-toast";
import { Button } from "@/components/ui/button";
import { Loader2, Languages, Clock, DollarSign } from 'lucide-react';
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
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";

// Define form schema
const localizationSchema = z.object({
  language: z.string().min(2),
  dateFormat: z.string().min(2),
  timeFormat: z.enum(['12h', '24h']),
  timezone: z.string().min(2),
  currency: z.string().min(3),
  goldUnit: z.enum(['gram', 'ounce', 'mithqal', 'tola']),
  numberFormat: z.enum(['1,234.56', '1.234,56']),
});

type LocalizationValues = z.infer<typeof localizationSchema>;

/**
 * LocalizationSettingsForm component handles user preferences for
 * language, date formats, time zone, and currency display options.
 */
export function LocalizationSettingsForm() {
  const [isLoading, setIsLoading] = useState(false);

  // Initialize form
  const form = useForm<LocalizationValues>({
    resolver: zodResolver(localizationSchema),
    defaultValues: {
      language: 'en-US',
      dateFormat: 'YYYY-MM-DD',
      timeFormat: '24h',
      timezone: 'Asia/Tehran',
      currency: 'IRR',
      goldUnit: 'gram',
      numberFormat: '1,234.56',
    },
  });

  // Define available options
  const languages = [
    { value: 'en-US', label: 'English (US)' },
    { value: 'en-GB', label: 'English (UK)' },
    { value: 'fa-IR', label: 'Persian (فارسی)' },
    { value: 'ar-SA', label: 'Arabic (العربية)' },
    { value: 'fr-FR', label: 'French (Français)' },
    { value: 'de-DE', label: 'German (Deutsch)' },
  ];

  const dateFormats = [
    { value: 'YYYY-MM-DD', label: 'YYYY-MM-DD (2023-01-31)' },
    { value: 'MM/DD/YYYY', label: 'MM/DD/YYYY (01/31/2023)' },
    { value: 'DD/MM/YYYY', label: 'DD/MM/YYYY (31/01/2023)' },
    { value: 'YYYY/MM/DD', label: 'YYYY/MM/DD (2023/01/31)' },
    { value: 'MMM DD, YYYY', label: 'MMM DD, YYYY (Jan 31, 2023)' },
  ];

  const timezones = [
    { value: 'Asia/Tehran', label: 'Tehran (GMT+3:30)' },
    { value: 'Asia/Dubai', label: 'Dubai (GMT+4:00)' },
    { value: 'Europe/London', label: 'London (GMT+0:00)' },
    { value: 'America/New_York', label: 'New York (GMT-5:00)' },
    { value: 'Asia/Tokyo', label: 'Tokyo (GMT+9:00)' },
    { value: 'Australia/Sydney', label: 'Sydney (GMT+11:00)' },
  ];

  const currencies = [
    { value: 'IRR', label: 'Iranian Rial (IRR)' },
    { value: 'USD', label: 'US Dollar (USD)' },
    { value: 'EUR', label: 'Euro (EUR)' },
    { value: 'GBP', label: 'British Pound (GBP)' },
    { value: 'JPY', label: 'Japanese Yen (JPY)' },
    { value: 'AED', label: 'UAE Dirham (AED)' },
  ];

  const goldUnits = [
    { value: 'gram', label: 'Gram (g)' },
    { value: 'ounce', label: 'Troy Ounce (oz t)' },
    { value: 'mithqal', label: 'Mithqal (مثقال)' },
    { value: 'tola', label: 'Tola (तोला)' },
  ];

  // Load user localization settings
  useEffect(() => {
    async function loadLocalizationSettings() {
      try {
        setIsLoading(true);
        const response = await fetch('/api/user/localization-settings');
        
        if (response.ok) {
          const data = await response.json();
          // Update form with fetched data
          form.reset(data);
        }
      } catch (error) {
        console.error('Error fetching localization settings:', error);
      } finally {
        setIsLoading(false);
      }
    }

    loadLocalizationSettings();
  }, [form]);

  // Handle form submission
  async function onSubmit(values: LocalizationValues) {
    try {
      setIsLoading(true);
      
      // Call API to update localization settings
      const response = await fetch('/api/user/localization-settings', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(values),
      });

      if (!response.ok) {
        throw new Error('Failed to update localization settings');
      }

      toast({
        title: "Localization Settings Updated",
        description: "Your regional preferences have been saved successfully.",
      });
    } catch (error) {
      console.error('Error updating localization settings:', error);
      toast({
        title: "Update Failed",
        description: "We couldn't update your localization settings. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
        {/* Language Selection */}
        <div className="space-y-4">
          <div>
            <h3 className="text-lg font-medium">Language</h3>
            <p className="text-sm text-muted-foreground">
              Choose your preferred language for the application interface.
            </p>
          </div>

          <FormField
            control={form.control}
            name="language"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Display Language</FormLabel>
                <Select
                  disabled={isLoading}
                  onValueChange={field.onChange}
                  defaultValue={field.value}
                >
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue placeholder="Select a language" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    {languages.map((language) => (
                      <SelectItem key={language.value} value={language.value}>
                        {language.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <FormDescription>
                  This will change the language throughout the application.
                </FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        <Separator />

        {/* Date & Time Format */}
        <div className="space-y-4">
          <div>
            <h3 className="text-lg font-medium">Date & Time Format</h3>
            <p className="text-sm text-muted-foreground">
              Customize how dates and times are displayed.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <FormField
              control={form.control}
              name="dateFormat"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Date Format</FormLabel>
                  <Select
                    disabled={isLoading}
                    onValueChange={field.onChange}
                    defaultValue={field.value}
                  >
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Select a date format" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {dateFormats.map((format) => (
                        <SelectItem key={format.value} value={format.value}>
                          {format.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="timeFormat"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Time Format</FormLabel>
                  <Select
                    disabled={isLoading}
                    onValueChange={field.onChange}
                    defaultValue={field.value}
                  >
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Select a time format" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="12h">12-hour (1:30 PM)</SelectItem>
                      <SelectItem value="24h">24-hour (13:30)</SelectItem>
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>

          <FormField
            control={form.control}
            name="timezone"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Time Zone</FormLabel>
                <Select
                  disabled={isLoading}
                  onValueChange={field.onChange}
                  defaultValue={field.value}
                >
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue placeholder="Select your time zone" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    {timezones.map((timezone) => (
                      <SelectItem key={timezone.value} value={timezone.value}>
                        {timezone.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <FormDescription>
                  All times will be displayed in your selected time zone.
                </FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        <Separator />

        {/* Currency & Number Format */}
        <div className="space-y-4">
          <div>
            <h3 className="text-lg font-medium">Currency & Units</h3>
            <p className="text-sm text-muted-foreground">
              Set your preferred currency and number formatting.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <FormField
              control={form.control}
              name="currency"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Default Currency</FormLabel>
                  <Select
                    disabled={isLoading}
                    onValueChange={field.onChange}
                    defaultValue={field.value}
                  >
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Select a currency" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {currencies.map((currency) => (
                        <SelectItem key={currency.value} value={currency.value}>
                          {currency.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="goldUnit"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Gold Unit</FormLabel>
                  <Select
                    disabled={isLoading}
                    onValueChange={field.onChange}
                    defaultValue={field.value}
                  >
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Select gold unit" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {goldUnits.map((unit) => (
                        <SelectItem key={unit.value} value={unit.value}>
                          {unit.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>

          <FormField
            control={form.control}
            name="numberFormat"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Number Format</FormLabel>
                <Select
                  disabled={isLoading}
                  onValueChange={field.onChange}
                  defaultValue={field.value}
                >
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue placeholder="Select number format" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    <SelectItem value="1,234.56">1,234.56 (US/UK)</SelectItem>
                    <SelectItem value="1.234,56">1.234,56 (EU)</SelectItem>
                  </SelectContent>
                </Select>
                <FormDescription>
                  This affects how numbers are displayed throughout the application.
                </FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        <Button type="submit" disabled={isLoading} className="w-full">
          {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          Save Localization Settings
        </Button>
      </form>
    </Form>
  );
} 