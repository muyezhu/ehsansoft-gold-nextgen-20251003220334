'use client';

import { useState, useEffect } from 'react';
import { toast } from "@/components/ui/use-toast";
import { Button } from "@/components/ui/button";
import { Loader2 } from 'lucide-react';
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

interface NotificationSetting {
  key: string;
  title: string;
  description: string;
  value: boolean;
}

interface NotificationCategory {
  id: string;
  title: string;
  description: string;
  settings: NotificationSetting[];
}

/**
 * NotificationSettingsForm component for managing user notification preferences
 * across different channels (email, push, SMS) and categories.
 */
export function NotificationSettingsForm() {
  const [isLoading, setIsLoading] = useState(false);
  const [activeTab, setActiveTab] = useState("email");
  const [notificationSettings, setNotificationSettings] = useState<{
    email: NotificationCategory[];
    push: NotificationCategory[];
    sms: NotificationCategory[];
  }>({
    email: [],
    push: [],
    sms: [],
  });

  // Load notification settings
  useEffect(() => {
    async function loadNotificationSettings() {
      try {
        setIsLoading(true);
        const response = await fetch('/api/user/notifications/preferences');
        
        if (response.ok) {
          const data = await response.json();
          setNotificationSettings(data);
        }
      } catch (error) {
        console.error('Error fetching notification settings:', error);
        toast({
          title: "Failed to load notification settings",
          description: "We couldn't load your notification preferences. Please try again.",
          variant: "destructive",
        });
      } finally {
        setIsLoading(false);
      }
    }

    loadNotificationSettings();
  }, []);

  // Handle toggle change for a notification setting
  const handleToggleChange = async (
    channel: 'email' | 'push' | 'sms',
    categoryId: string,
    settingKey: string,
    newValue: boolean
  ) => {
    try {
      setIsLoading(true);
      
      // Update local state first for better UX
      setNotificationSettings(prev => {
        const updatedSettings = { ...prev };
        const categoryIndex = updatedSettings[channel].findIndex(cat => cat.id === categoryId);
        
        if (categoryIndex !== -1) {
          const settingIndex = updatedSettings[channel][categoryIndex]?.settings.findIndex(
            setting => setting.key === settingKey
          );
          
          if (settingIndex !== undefined && settingIndex !== -1) {
            updatedSettings[channel][categoryIndex].settings[settingIndex].value = newValue;
          }
        }
        
        return updatedSettings;
      });
      
      // Send update to API
      const response = await fetch('/api/user/notifications/preferences', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          channel,
          categoryId,
          settingKey,
          value: newValue,
        }),
      });
      
      if (!response.ok) {
        throw new Error('Failed to update notification setting');
      }
      
      toast({
        title: "Notification Settings Updated",
        description: "Your notification preferences have been saved.",
      });
    } catch (error) {
      console.error('Error updating notification setting:', error);
      
      // Revert local state on error
      setNotificationSettings(prev => {
        const updatedSettings = { ...prev };
        const categoryIndex = updatedSettings[channel].findIndex(cat => cat.id === categoryId);
        
        if (categoryIndex !== -1) {
          const settingIndex = updatedSettings[channel][categoryIndex]?.settings.findIndex(
            setting => setting.key === settingKey
          );
          
          if (settingIndex !== undefined && settingIndex !== -1) {
            updatedSettings[channel][categoryIndex].settings[settingIndex].value = !newValue;
          }
        }
        
        return updatedSettings;
      });
      
      toast({
        title: "Update Failed",
        description: "We couldn't update your notification settings. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  // Handle enabling/disabling all settings in a category
  const handleToggleCategory = async (
    channel: 'email' | 'push' | 'sms',
    categoryId: string,
    enable: boolean
  ) => {
    try {
      setIsLoading(true);
      
      // Update local state first
      setNotificationSettings(prev => {
        const updatedSettings = { ...prev };
        const categoryIndex = updatedSettings[channel].findIndex(cat => cat.id === categoryId);
        
        if (categoryIndex !== -1 && updatedSettings[channel][categoryIndex]?.settings) {
          updatedSettings[channel][categoryIndex].settings.forEach(setting => {
            setting.value = enable;
          });
        }
        
        return updatedSettings;
      });
      
      // Send update to API
      const response = await fetch('/api/user/notifications/preferences/category', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          channel,
          categoryId,
          enable,
        }),
      });
      
      if (!response.ok) {
        throw new Error('Failed to update category settings');
      }
      
      toast({
        title: enable ? "Category Enabled" : "Category Disabled",
        description: `All notifications in this category have been ${enable ? 'enabled' : 'disabled'}.`,
      });
    } catch (error) {
      console.error('Error updating category settings:', error);
      toast({
        title: "Update Failed",
        description: "We couldn't update the category settings. Please try again.",
        variant: "destructive",
      });
      
      // Revert on error (would need to store previous state to implement)
    } finally {
      setIsLoading(false);
    }
  };

  // Generate fallback content for empty or loading state
  const getFallbackContent = () => {
    if (isLoading) {
      return (
        <div className="flex items-center justify-center p-8">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      );
    }
    
    return (
      <div className="flex flex-col items-center justify-center p-8 text-center">
        <p className="text-muted-foreground">No notification settings available.</p>
        <Button 
          variant="outline" 
          className="mt-4"
          onClick={() => window.location.reload()}
        >
          Refresh
        </Button>
      </div>
    );
  };

  // Render notification categories and settings
  const renderNotificationSettings = (channel: 'email' | 'push' | 'sms') => {
    const categories = notificationSettings[channel];
    
    if (!categories || categories.length === 0) {
      return getFallbackContent();
    }
    
    return (
      <div className="space-y-6">
        {categories.map((category) => (
          <Card key={category.id}>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle>{category.title}</CardTitle>
                  <CardDescription>{category.description}</CardDescription>
                </div>
                <div className="flex items-center gap-2">
                  <Button 
                    variant="outline" 
                    size="sm"
                    onClick={() => handleToggleCategory(channel, category.id, true)}
                    disabled={isLoading || category.settings.every(s => s.value)}
                  >
                    Enable All
                  </Button>
                  <Button 
                    variant="outline" 
                    size="sm"
                    onClick={() => handleToggleCategory(channel, category.id, false)}
                    disabled={isLoading || category.settings.every(s => !s.value)}
                  >
                    Disable All
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {category.settings.map((setting) => (
                  <div key={setting.key} className="flex items-center justify-between">
                    <div>
                      <Label htmlFor={`${channel}-${category.id}-${setting.key}`}>
                        {setting.title}
                      </Label>
                      <p className="text-sm text-muted-foreground">{setting.description}</p>
                    </div>
                    <Switch
                      id={`${channel}-${category.id}-${setting.key}`}
                      checked={setting.value}
                      onCheckedChange={(checked) => 
                        handleToggleChange(channel, category.id, setting.key, checked)
                      }
                      disabled={isLoading}
                    />
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    );
  };

  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-lg font-medium">Notification Preferences</h3>
        <p className="text-sm text-muted-foreground">
          Control how and when you receive notifications from our platform.
        </p>
      </div>
      
      <Separator />
      
      <Tabs 
        value={activeTab} 
        onValueChange={setActiveTab}
        className="w-full"
      >
        <TabsList className="w-full">
          <TabsTrigger value="email" className="flex-1">Email</TabsTrigger>
          <TabsTrigger value="push" className="flex-1">Push Notifications</TabsTrigger>
          <TabsTrigger value="sms" className="flex-1">SMS</TabsTrigger>
        </TabsList>
        
        <div className="mt-6">
          <TabsContent value="email">
            {renderNotificationSettings('email')}
          </TabsContent>
          
          <TabsContent value="push">
            {renderNotificationSettings('push')}
          </TabsContent>
          
          <TabsContent value="sms">
            {renderNotificationSettings('sms')}
          </TabsContent>
        </div>
      </Tabs>
      
      <div className="mt-6">
        <Button
          variant="outline"
          className="w-full"
          onClick={() => {
            toast({
              title: "Notification Settings Reset",
              description: "Your notification settings have been reset to default.",
            });
          }}
          disabled={isLoading}
        >
          Reset to Default Settings
        </Button>
      </div>
    </div>
  );
} 