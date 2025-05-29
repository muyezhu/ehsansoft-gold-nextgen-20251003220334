'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { getServerSession } from '~/lib/auth';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '~/components/ui/tabs';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '~/components/ui/card';
import { Separator } from '~/components/ui/separator';
import { Button } from '~/components/ui/button';
import { User, Settings, Globe, Bell, Shield, LogOut } from 'lucide-react';

// Import profile settings components
import { ProfileSettingsForm } from '~/components/profile/ProfileSettingsForm';
import { AppearanceSettingsForm } from '~/components/profile/AppearanceSettingsForm';
import { LocalizationSettingsForm } from '~/components/profile/LocalizationSettingsForm';
import { NotificationSettingsForm } from '~/components/profile/NotificationSettingsForm';
import { SecuritySettingsForm } from '~/components/profile/SecuritySettingsForm';

/**
 * User Profile Page
 * 
 * A comprehensive page for users to manage all their account settings
 * including profile details, appearance preferences, localization,
 * notification settings, and security options.
 */
export default function ProfilePage() {
  const [activeTab, setActiveTab] = useState('profile');
  const router = useRouter();

  const handleTabChange = (value: string) => {
    setActiveTab(value);
    
    // Update URL without reloading the page
    const url = new URL(window.location.href);
    url.searchParams.set('tab', value);
    window.history.pushState({}, '', url);
  };

  // Handle sign out
  const handleSignOut = async () => {
    try {
      await fetch('/api/auth/signout', { method: 'POST' });
      router.push('/');
    } catch (error) {
      console.error('Error signing out:', error);
    }
  };

  return (
    <div className="container max-w-6xl mx-auto py-10 px-4 sm:px-6">
      <div className="flex flex-col md:flex-row gap-8">
        {/* Sidebar */}
        <div className="w-full md:w-64 flex-none">
          <Card>
            <CardHeader>
              <CardTitle>Account Settings</CardTitle>
              <CardDescription>
                Manage your account preferences and settings
              </CardDescription>
            </CardHeader>
            <CardContent className="p-0">
              <TabsList className="grid grid-cols-1 h-auto bg-transparent w-full">
                <TabsTrigger
                  value="profile"
                  className={`flex items-center justify-start px-4 py-3 data-[state=active]:bg-accent data-[state=active]:text-accent-foreground rounded-none border-l-2 border-transparent data-[state=active]:border-primary text-left`}
                  onClick={() => handleTabChange('profile')}
                  data-state={activeTab === 'profile' ? 'active' : 'inactive'}
                >
                  <User className="mr-2 h-4 w-4" />
                  <span>Profile</span>
                </TabsTrigger>
                <TabsTrigger
                  value="appearance"
                  className={`flex items-center justify-start px-4 py-3 data-[state=active]:bg-accent data-[state=active]:text-accent-foreground rounded-none border-l-2 border-transparent data-[state=active]:border-primary text-left`}
                  onClick={() => handleTabChange('appearance')}
                  data-state={activeTab === 'appearance' ? 'active' : 'inactive'}
                >
                  <Settings className="mr-2 h-4 w-4" />
                  <span>Appearance</span>
                </TabsTrigger>
                <TabsTrigger
                  value="localization"
                  className={`flex items-center justify-start px-4 py-3 data-[state=active]:bg-accent data-[state=active]:text-accent-foreground rounded-none border-l-2 border-transparent data-[state=active]:border-primary text-left`}
                  onClick={() => handleTabChange('localization')}
                  data-state={activeTab === 'localization' ? 'active' : 'inactive'}
                >
                  <Globe className="mr-2 h-4 w-4" />
                  <span>Localization</span>
                </TabsTrigger>
                <TabsTrigger
                  value="notifications"
                  className={`flex items-center justify-start px-4 py-3 data-[state=active]:bg-accent data-[state=active]:text-accent-foreground rounded-none border-l-2 border-transparent data-[state=active]:border-primary text-left`}
                  onClick={() => handleTabChange('notifications')}
                  data-state={activeTab === 'notifications' ? 'active' : 'inactive'}
                >
                  <Bell className="mr-2 h-4 w-4" />
                  <span>Notifications</span>
                </TabsTrigger>
                <TabsTrigger
                  value="security"
                  className={`flex items-center justify-start px-4 py-3 data-[state=active]:bg-accent data-[state=active]:text-accent-foreground rounded-none border-l-2 border-transparent data-[state=active]:border-primary text-left`}
                  onClick={() => handleTabChange('security')}
                  data-state={activeTab === 'security' ? 'active' : 'inactive'}
                >
                  <Shield className="mr-2 h-4 w-4" />
                  <span>Security</span>
                </TabsTrigger>
              </TabsList>
              <Separator />
              <div className="p-4">
                <Button 
                  variant="outline" 
                  className="w-full justify-start text-destructive hover:text-destructive hover:bg-destructive/10"
                  onClick={handleSignOut}
                >
                  <LogOut className="mr-2 h-4 w-4" />
                  <span>Sign out</span>
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Main Content */}
        <div className="flex-1">
          <Tabs value={activeTab} onValueChange={handleTabChange} className="w-full">
            <TabsContent value="profile" className="mt-0">
              <Card>
                <CardHeader>
                  <CardTitle>Profile Settings</CardTitle>
                  <CardDescription>
                    Manage your personal information and account details
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <ProfileSettingsForm />
                </CardContent>
              </Card>
            </TabsContent>
            
            <TabsContent value="appearance" className="mt-0">
              <Card>
                <CardHeader>
                  <CardTitle>Appearance Settings</CardTitle>
                  <CardDescription>
                    Customize how the application looks and behaves
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <AppearanceSettingsForm />
                </CardContent>
              </Card>
            </TabsContent>
            
            <TabsContent value="localization" className="mt-0">
              <Card>
                <CardHeader>
                  <CardTitle>Localization Settings</CardTitle>
                  <CardDescription>
                    Set your preferred language, formats, and regional preferences
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <LocalizationSettingsForm />
                </CardContent>
              </Card>
            </TabsContent>
            
            <TabsContent value="notifications" className="mt-0">
              <Card>
                <CardHeader>
                  <CardTitle>Notification Settings</CardTitle>
                  <CardDescription>
                    Control how and when you receive notifications
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <NotificationSettingsForm />
                </CardContent>
              </Card>
            </TabsContent>
            
            <TabsContent value="security" className="mt-0">
              <Card>
                <CardHeader>
                  <CardTitle>Security Settings</CardTitle>
                  <CardDescription>
                    Manage your account security and privacy options
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <SecuritySettingsForm />
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </div>
      </div>
    </div>
  );
}

// Server component to handle redirect if not authenticated
export async function getServerSideProps() {
  const session = await getServerSession();
  
  if (!session) {
    return {
      redirect: {
        destination: '/signin?callbackUrl=/profile',
        permanent: false,
      },
    };
  }
  
  return { props: {} };
} 