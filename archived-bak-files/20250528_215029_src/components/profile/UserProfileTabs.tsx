'use client';

import { useState } from 'react';
import { 
  User, 
  Shield, 
  Bell, 
  Settings, 
  CreditCard, 
  Smartphone,
  Globe
} from 'lucide-react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { PersonalInfoForm } from './PersonalInfoForm';
import { SecuritySettingsForm } from './SecuritySettingsForm';
import { NotificationPreferencesForm } from './NotificationPreferencesForm';
import { AppearanceSettingsForm } from './AppearanceSettingsForm';
import { PaymentMethodsForm } from './PaymentMethodsForm';
import { LocalizationSettingsForm } from './LocalizationSettingsForm';

/**
 * UserProfileTabs component provides a tabbed interface for managing
 * all aspects of a user's profile and settings.
 */
export function UserProfileTabs() {
  const [activeTab, setActiveTab] = useState("personal-info");

  return (
    <div className="w-full space-y-6">
      <div className="flex flex-col space-y-2">
        <h1 className="text-3xl font-bold tracking-tight">Account Settings</h1>
        <p className="text-muted-foreground">
          Manage your personal information, security settings, and preferences.
        </p>
      </div>

      <Tabs 
        value={activeTab} 
        onValueChange={setActiveTab} 
        className="w-full"
      >
        <TabsList className="grid grid-cols-3 md:grid-cols-6 mb-8">
          <TabsTrigger value="personal-info" className="flex items-center justify-center gap-2">
            <User className="h-4 w-4" />
            <span className="hidden md:inline">Personal Info</span>
          </TabsTrigger>
          <TabsTrigger value="security" className="flex items-center justify-center gap-2">
            <Shield className="h-4 w-4" />
            <span className="hidden md:inline">Security</span>
          </TabsTrigger>
          <TabsTrigger value="notifications" className="flex items-center justify-center gap-2">
            <Bell className="h-4 w-4" />
            <span className="hidden md:inline">Notifications</span>
          </TabsTrigger>
          <TabsTrigger value="appearance" className="flex items-center justify-center gap-2">
            <Settings className="h-4 w-4" />
            <span className="hidden md:inline">Appearance</span>
          </TabsTrigger>
          <TabsTrigger value="localization" className="flex items-center justify-center gap-2">
            <Globe className="h-4 w-4" />
            <span className="hidden md:inline">Localization</span>
          </TabsTrigger>
          <TabsTrigger value="payment-methods" className="flex items-center justify-center gap-2">
            <CreditCard className="h-4 w-4" />
            <span className="hidden md:inline">Payment</span>
          </TabsTrigger>
        </TabsList>

        <TabsContent value="personal-info" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Personal Information</CardTitle>
              <CardDescription>
                Manage your personal details and contact information.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <PersonalInfoForm />
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="security" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Security Settings</CardTitle>
              <CardDescription>
                Manage your account security, including two-factor authentication and password settings.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <SecuritySettingsForm />
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="notifications" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Notification Preferences</CardTitle>
              <CardDescription>
                Control which notifications you receive and how they are delivered.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <NotificationPreferencesForm />
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="appearance" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Appearance Settings</CardTitle>
              <CardDescription>
                Customize the look and feel of your interface.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <AppearanceSettingsForm />
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="localization" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Localization Settings</CardTitle>
              <CardDescription>
                Customize language, currency, and regional preferences.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <LocalizationSettingsForm />
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="payment-methods" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Payment Methods</CardTitle>
              <CardDescription>
                Manage your payment methods and preferences.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <PaymentMethodsForm />
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
} 