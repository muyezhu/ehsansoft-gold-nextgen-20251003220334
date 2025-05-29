'use client';

import { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { toast } from "@/components/ui/use-toast";
import { Button } from "@/components/ui/button";
import { Loader2, Monitor, Moon, Sun } from 'lucide-react';
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { Separator } from "@/components/ui/separator";

// Define form schema
const appearanceSchema = z.object({
  theme: z.enum(['light', 'dark', 'system']),
  fontSize: z.number().min(80).max(120),
  reducedMotion: z.boolean(),
  reducedBrightness: z.boolean(),
  highContrast: z.boolean(),
  denseUi: z.boolean(),
  animationsEnabled: z.boolean(),
});

type AppearanceValues = z.infer<typeof appearanceSchema>;

/**
 * AppearanceSettingsForm component handles user interface customization preferences
 * including theme selection, font size, and accessibility settings.
 */
export function AppearanceSettingsForm() {
  const [isLoading, setIsLoading] = useState(false);

  // Initialize form
  const form = useForm<AppearanceValues>({
    resolver: zodResolver(appearanceSchema),
    defaultValues: {
      theme: 'system',
      fontSize: 100,
      reducedMotion: false,
      reducedBrightness: false,
      highContrast: false,
      denseUi: false,
      animationsEnabled: true,
    },
  });

  // Load user appearance settings
  useEffect(() => {
    async function loadAppearanceSettings() {
      try {
        setIsLoading(true);
        const response = await fetch('/api/user/appearance-settings');
        
        if (response.ok) {
          const data = await response.json();
          // Update form with fetched data
          form.reset(data);
        }
      } catch (error) {
        console.error('Error fetching appearance settings:', error);
      } finally {
        setIsLoading(false);
      }
    }

    loadAppearanceSettings();
  }, [form]);

  // Handle form submission
  async function onSubmit(values: AppearanceValues) {
    try {
      setIsLoading(true);
      
      // Call API to update appearance settings
      const response = await fetch('/api/user/appearance-settings', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(values),
      });

      if (!response.ok) {
        throw new Error('Failed to update appearance settings');
      }

      // Apply theme changes immediately
      if (typeof window !== 'undefined') {
        const { theme } = values;
        if (theme === 'dark') {
          document.documentElement.classList.add('dark');
        } else if (theme === 'light') {
          document.documentElement.classList.remove('dark');
        } else {
          // System theme
          const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
          if (prefersDark) {
            document.documentElement.classList.add('dark');
          } else {
            document.documentElement.classList.remove('dark');
          }
        }
      }

      toast({
        title: "Appearance Settings Updated",
        description: "Your interface preferences have been saved successfully.",
      });
    } catch (error) {
      console.error('Error updating appearance settings:', error);
      toast({
        title: "Update Failed",
        description: "We couldn't update your appearance settings. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
        {/* Theme Selection */}
        <div className="space-y-4">
          <div>
            <h3 className="text-lg font-medium">Theme</h3>
            <p className="text-sm text-muted-foreground">
              Select your preferred color theme for the application.
            </p>
          </div>

          <FormField
            control={form.control}
            name="theme"
            render={({ field }) => (
              <FormItem className="space-y-3">
                <FormControl>
                  <RadioGroup
                    onValueChange={field.onChange}
                    value={field.value}
                    className="grid grid-cols-3 gap-4"
                    disabled={isLoading}
                  >
                    <FormItem className="flex flex-col items-center justify-between rounded-lg border p-4 space-y-2">
                      <FormControl>
                        <RadioGroupItem value="light" className="sr-only" />
                      </FormControl>
                      <Sun className="h-6 w-6" />
                      <FormLabel className="font-normal">Light</FormLabel>
                    </FormItem>
                    
                    <FormItem className="flex flex-col items-center justify-between rounded-lg border p-4 space-y-2">
                      <FormControl>
                        <RadioGroupItem value="dark" className="sr-only" />
                      </FormControl>
                      <Moon className="h-6 w-6" />
                      <FormLabel className="font-normal">Dark</FormLabel>
                    </FormItem>
                    
                    <FormItem className="flex flex-col items-center justify-between rounded-lg border p-4 space-y-2">
                      <FormControl>
                        <RadioGroupItem value="system" className="sr-only" />
                      </FormControl>
                      <Monitor className="h-6 w-6" />
                      <FormLabel className="font-normal">System</FormLabel>
                    </FormItem>
                  </RadioGroup>
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        <Separator />

        {/* Font Size */}
        <div className="space-y-4">
          <div>
            <h3 className="text-lg font-medium">Font Size</h3>
            <p className="text-sm text-muted-foreground">
              Adjust the relative text size used throughout the application.
            </p>
          </div>

          <FormField
            control={form.control}
            name="fontSize"
            render={({ field }) => (
              <FormItem>
                <div className="flex items-center justify-between mb-2">
                  <FormLabel>Size: {field.value}%</FormLabel>
                </div>
                <FormControl>
                  <Slider
                    min={80}
                    max={120}
                    step={5}
                    defaultValue={[field.value]}
                    onValueChange={(value) => field.onChange(value[0])}
                    disabled={isLoading}
                  />
                </FormControl>
                <div className="flex justify-between mt-2">
                  <span className="text-xs">Smaller</span>
                  <span className="text-xs">Default</span>
                  <span className="text-xs">Larger</span>
                </div>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        <Separator />

        {/* Accessibility Options */}
        <div className="space-y-4">
          <div>
            <h3 className="text-lg font-medium">Accessibility</h3>
            <p className="text-sm text-muted-foreground">
              Adjust settings to improve your experience with the application.
            </p>
          </div>

          <div className="grid gap-4">
            <FormField
              control={form.control}
              name="reducedMotion"
              render={({ field }) => (
                <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                  <div className="space-y-0.5">
                    <FormLabel className="text-base">Reduced Motion</FormLabel>
                    <FormDescription>
                      Minimize animations throughout the interface.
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
              name="reducedBrightness"
              render={({ field }) => (
                <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                  <div className="space-y-0.5">
                    <FormLabel className="text-base">Reduced Brightness</FormLabel>
                    <FormDescription>
                      Lower the brightness of bright elements.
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
              name="highContrast"
              render={({ field }) => (
                <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                  <div className="space-y-0.5">
                    <FormLabel className="text-base">High Contrast</FormLabel>
                    <FormDescription>
                      Increase contrast between elements for better visibility.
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

        {/* Interface Density */}
        <div className="space-y-4">
          <div>
            <h3 className="text-lg font-medium">Interface Preferences</h3>
            <p className="text-sm text-muted-foreground">
              Customize how the interface is displayed.
            </p>
          </div>

          <div className="grid gap-4">
            <FormField
              control={form.control}
              name="denseUi"
              render={({ field }) => (
                <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                  <div className="space-y-0.5">
                    <FormLabel className="text-base">Compact Mode</FormLabel>
                    <FormDescription>
                      Use a more compact layout with less padding.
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
              name="animationsEnabled"
              render={({ field }) => (
                <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                  <div className="space-y-0.5">
                    <FormLabel className="text-base">Animations</FormLabel>
                    <FormDescription>
                      Enable animations for a more dynamic experience.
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

        <Button type="submit" disabled={isLoading} className="w-full">
          {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          Save Appearance Settings
        </Button>
      </form>
    </Form>
  );
} 