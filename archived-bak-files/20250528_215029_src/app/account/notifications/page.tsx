'use client';

import React, { useState, useEffect } from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  Card, 
  CardContent, 
  CardDescription, 
  CardHeader, 
  CardTitle 
} from '@/components/ui/card';
import { NotificationList } from '@/components/ui/notifications/NotificationList';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { 
  BellRing, 
  Clock, 
  AlertTriangle, 
  Bell, 
  BellOff,
  Settings,
  Loader2
} from 'lucide-react';
import { toast } from '@/components/ui/use-toast';
import { notificationService } from '@/lib/notifications/service';
import { 
  NotificationChannel, 
  NotificationType, 
  NotificationPreferences,
  NotificationPreferenceSettings
} from '@/lib/notifications/types';

export default function NotificationsPage() {
  const [activeTab, setActiveTab] = useState('all');
  const [preferences, setPreferences] = useState<NotificationPreferences | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Fetch notification preferences
  useEffect(() => {
    const fetchPreferences = async () => {
      try {
        setIsLoading(true);
        setError(null);
        const prefs = await notificationService.getPreferences();
        setPreferences(prefs);
      } catch (err) {
        console.error('Failed to fetch notification preferences:', err);
        setError('Failed to load notification preferences');
        toast({
          title: 'Error',
          description: 'Could not load your notification settings',
          variant: 'destructive',
        });
      } finally {
        setIsLoading(false);
      }
    };

    fetchPreferences();
  }, []);

  // Handle preference changes
  const handlePreferenceChange = (
    type: NotificationType, 
    channel: NotificationChannel, 
    enabled: boolean
  ) => {
    if (!preferences) return;

    // Create a deep copy of the preferences object
    const updatedPreferences = JSON.parse(JSON.stringify(preferences)) as NotificationPreferences;
    
    // Update the specific channel for the notification type
    updatedPreferences.settings[type][channel] = enabled;
    
    // Update state
    setPreferences(updatedPreferences);
  };

  // Handle quiet hours changes
  const handleQuietHoursChange = (field: keyof typeof preferences.quietHours, value: any) => {
    if (!preferences) return;

    const updatedPreferences = { ...preferences };
    
    if (field === 'enabled') {
      updatedPreferences.quietHours.enabled = value as boolean;
    } else if (field === 'start' || field === 'end') {
      updatedPreferences.quietHours[field] = value as string;
    }
    
    setPreferences(updatedPreferences);
  };

  // Save preferences
  const handleSavePreferences = async () => {
    if (!preferences) return;
    
    try {
      setIsSaving(true);
      await notificationService.updatePreferences(preferences);
      toast({
        title: 'Success',
        description: 'Your notification preferences have been saved',
      });
    } catch (err) {
      console.error('Failed to save notification preferences:', err);
      toast({
        title: 'Error',
        description: 'Failed to save your notification preferences',
        variant: 'destructive',
      });
    } finally {
      setIsSaving(false);
    }
  };

  // Notification type display information
  const notificationTypeInfo = {
    [NotificationType.ACCOUNT]: {
      title: 'Account',
      description: 'Security alerts, account changes, and password updates',
      icon: <Settings className="h-4 w-4" />,
    },
    [NotificationType.TRANSACTION]: {
      title: 'Transactions',
      description: 'Deposits, withdrawals, and other account activities',
      icon: <Bell className="h-4 w-4" />,
    },
    [NotificationType.PRICE_ALERT]: {
      title: 'Price Alerts',
      description: 'Notifications for price changes and market movements',
      icon: <AlertTriangle className="h-4 w-4" />,
    },
    [NotificationType.SYSTEM]: {
      title: 'System',
      description: 'Platform updates, maintenance, and service announcements',
      icon: <Bell className="h-4 w-4" />,
    },
    [NotificationType.MARKETING]: {
      title: 'Marketing',
      description: 'Promotions, new features, and special offers',
      icon: <BellRing className="h-4 w-4" />,
    },
  };

  return (
    <div className="container max-w-4xl py-8">
      <h1 className="text-3xl font-bold mb-6">Notifications</h1>
      
      <Tabs defaultValue="all" value={activeTab} onValueChange={setActiveTab} className="mb-8">
        <TabsList className="grid w-full grid-cols-3 mb-8">
          <TabsTrigger value="all">All Notifications</TabsTrigger>
          <TabsTrigger value="unread">Unread</TabsTrigger>
          <TabsTrigger value="preferences">Preferences</TabsTrigger>
        </TabsList>
        
        <TabsContent value="all">
          <Card>
            <CardHeader>
              <CardTitle>All Notifications</CardTitle>
              <CardDescription>
                View all notifications sent to your account
              </CardDescription>
            </CardHeader>
            <CardContent>
              <NotificationList 
                showAllNotifications={true} 
                limit={50}
                maxHeight={600} 
                emptyMessage="You don't have any notifications yet"
              />
            </CardContent>
          </Card>
        </TabsContent>
        
        <TabsContent value="unread">
          <Card>
            <CardHeader>
              <CardTitle>Unread Notifications</CardTitle>
              <CardDescription>
                View your unread notifications
              </CardDescription>
            </CardHeader>
            <CardContent>
              <NotificationList 
                showAllNotifications={false}
                limit={50} 
                maxHeight={600}
                emptyMessage="You don't have any unread notifications"
              />
            </CardContent>
          </Card>
        </TabsContent>
        
        <TabsContent value="preferences">
          <Card>
            <CardHeader>
              <CardTitle>Notification Preferences</CardTitle>
              <CardDescription>
                Manage how and when you receive notifications
              </CardDescription>
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <div className="flex justify-center items-center py-12">
                  <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
                </div>
              ) : error ? (
                <div className="text-center py-8 text-muted-foreground">
                  <AlertTriangle className="mx-auto h-8 w-8 mb-4" />
                  <p>{error}</p>
                  <Button 
                    variant="outline" 
                    size="sm" 
                    className="mt-4"
                    onClick={() => window.location.reload()}
                  >
                    Try again
                  </Button>
                </div>
              ) : (
                <>
                  {/* Notification channels by type */}
                  <div className="space-y-6">
                    <div className="grid grid-cols-3 text-sm font-medium pb-2 border-b">
                      <div>Notification Type</div>
                      <div>Email</div>
                      <div>In-App</div>
                    </div>
                    
                    {Object.entries(preferences?.settings || {}).map(([type, channels]) => (
                      <div key={type} className="grid grid-cols-3 items-center gap-4">
                        <div className="flex items-center gap-2">
                          {notificationTypeInfo[type as NotificationType]?.icon}
                          <div>
                            <div className="font-medium">
                              {notificationTypeInfo[type as NotificationType]?.title}
                            </div>
                            <div className="text-xs text-muted-foreground mt-0.5">
                              {notificationTypeInfo[type as NotificationType]?.description}
                            </div>
                          </div>
                        </div>
                        
                        <div>
                          <Switch 
                            checked={channels.email} 
                            onCheckedChange={(checked) => 
                              handlePreferenceChange(
                                type as NotificationType, 
                                NotificationChannel.EMAIL, 
                                checked
                              )
                            }
                          />
                        </div>
                        
                        <div>
                          <Switch 
                            checked={channels.inApp} 
                            onCheckedChange={(checked) => 
                              handlePreferenceChange(
                                type as NotificationType, 
                                NotificationChannel.IN_APP, 
                                checked
                              )
                            }
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                  
                  {/* Quiet hours */}
                  <div className="mt-10 pt-6 border-t">
                    <h3 className="text-lg font-medium flex items-center gap-2 mb-4">
                      <Clock className="h-5 w-5" />
                      Quiet Hours
                    </h3>
                    <p className="text-sm text-muted-foreground mb-6">
                      During quiet hours, you will not receive notifications except for critical security alerts.
                    </p>
                    
                    <div className="flex items-center justify-between mb-4">
                      <Label htmlFor="quiet-hours" className="flex items-center gap-2">
                        {preferences?.quietHours.enabled ? (
                          <BellOff className="h-4 w-4" />
                        ) : (
                          <Bell className="h-4 w-4" />
                        )}
                        Enable quiet hours
                      </Label>
                      <Switch 
                        id="quiet-hours"
                        checked={preferences?.quietHours.enabled} 
                        onCheckedChange={(checked) => 
                          handleQuietHoursChange('enabled', checked)
                        }
                      />
                    </div>
                    
                    <div className="grid grid-cols-2 gap-4 mt-4">
                      <div className="space-y-2">
                        <Label htmlFor="start-time">Start Time</Label>
                        <Select 
                          value={preferences?.quietHours.start}
                          onValueChange={(value) => 
                            handleQuietHoursChange('start', value)
                          }
                          disabled={!preferences?.quietHours.enabled}
                        >
                          <SelectTrigger id="start-time">
                            <SelectValue placeholder="Select start time" />
                          </SelectTrigger>
                          <SelectContent>
                            {Array.from({ length: 24 }).map((_, i) => (
                              <SelectItem key={i} value={`${i}:00`}>
                                {i === 0 ? '12:00 AM' : 
                                  i < 12 ? `${i}:00 AM` : 
                                  i === 12 ? '12:00 PM' : 
                                  `${i-12}:00 PM`}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                      
                      <div className="space-y-2">
                        <Label htmlFor="end-time">End Time</Label>
                        <Select
                          value={preferences?.quietHours.end}
                          onValueChange={(value) => 
                            handleQuietHoursChange('end', value)
                          }
                          disabled={!preferences?.quietHours.enabled}
                        >
                          <SelectTrigger id="end-time">
                            <SelectValue placeholder="Select end time" />
                          </SelectTrigger>
                          <SelectContent>
                            {Array.from({ length: 24 }).map((_, i) => (
                              <SelectItem key={i} value={`${i}:00`}>
                                {i === 0 ? '12:00 AM' : 
                                  i < 12 ? `${i}:00 AM` : 
                                  i === 12 ? '12:00 PM' : 
                                  `${i-12}:00 PM`}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                  </div>
                  
                  <div className="mt-8 flex justify-end">
                    <Button 
                      onClick={handleSavePreferences}
                      disabled={isLoading || isSaving}
                    >
                      {isSaving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                      Save Preferences
                    </Button>
                  </div>
                </>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
} 