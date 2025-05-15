"use client";

import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Info, WifiOff, Clock, AlertTriangle } from 'lucide-react';
import { useSessionMonitorContext, SessionMonitorProvider } from '@/components/providers/SessionMonitorProvider';
import SessionExpiredNotification from '@/components/ui/SessionExpiredNotification';
import NetworkErrorBanner from '@/components/ui/NetworkErrorBanner';

// Demo controller component
function EdgeCaseDemo() {
  const [showExpiredSession, setShowExpiredSession] = useState(false);
  const [showNetworkError, setShowNetworkError] = useState(false);
  const [errorPosition, setErrorPosition] = useState<'top' | 'bottom'>('top');
  const [countdownTime, setCountdownTime] = useState<number | null>(10);
  
  return (
    <div className="container mx-auto py-12 px-4">
      <h1 className="text-3xl font-bold mb-2">Edge Case Handling</h1>
      <p className="text-lg text-muted-foreground mb-8">
        These components handle edge cases like session expiration and network errors gracefully.
      </p>
      
      <Tabs defaultValue="session" className="mb-12">
        <TabsList className="mb-6">
          <TabsTrigger value="session" className="flex items-center gap-2">
            <Clock className="h-4 w-4" />
            <span>Session Expiration</span>
          </TabsTrigger>
          <TabsTrigger value="network" className="flex items-center gap-2">
            <WifiOff className="h-4 w-4" />
            <span>Network Error</span>
          </TabsTrigger>
        </TabsList>
        
        <TabsContent value="session">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <AlertTriangle className="h-5 w-5 text-amber-500" />
                  <span>Session Expiration Handling</span>
                </CardTitle>
                <CardDescription>
                  When a user's session expires, they'll see a notification prompting them to log in again.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-6">
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <Label htmlFor="show-expired-session">Show Session Expired Dialog</Label>
                      <Switch 
                        id="show-expired-session" 
                        checked={showExpiredSession}
                        onCheckedChange={setShowExpiredSession}
                      />
                    </div>
                    <p className="text-sm text-muted-foreground">
                      Toggle to demonstrate the session expired notification.
                    </p>
                  </div>
                  
                  <div className="space-y-2">
                    <Label>Auto-redirect Countdown</Label>
                    <ToggleGroup 
                      type="single" 
                      value={countdownTime === null ? 'disabled' : countdownTime.toString()}
                      onValueChange={(value) => {
                        if (value === 'disabled') {
                          setCountdownTime(null);
                        } else {
                          setCountdownTime(parseInt(value));
                        }
                      }}
                    >
                      <ToggleGroupItem value="5">5s</ToggleGroupItem>
                      <ToggleGroupItem value="10">10s</ToggleGroupItem>
                      <ToggleGroupItem value="30">30s</ToggleGroupItem>
                      <ToggleGroupItem value="disabled">Disabled</ToggleGroupItem>
                    </ToggleGroup>
                    <p className="text-sm text-muted-foreground">
                      Control the auto-redirect countdown timer or disable it completely.
                    </p>
                  </div>
                </div>
              </CardContent>
              <CardFooter>
                <Button 
                  onClick={() => setShowExpiredSession(!showExpiredSession)}
                  variant={showExpiredSession ? "destructive" : "default"}
                >
                  {showExpiredSession ? "Hide Notification" : "Show Session Expired"}
                </Button>
              </CardFooter>
            </Card>
            
            <Card>
              <CardHeader>
                <CardTitle>Preview</CardTitle>
                <CardDescription>
                  This is how the notification will appear to users when their session expires.
                </CardDescription>
              </CardHeader>
              <CardContent className="min-h-[300px] flex items-center justify-center bg-muted/30 rounded-md relative overflow-hidden">
                {showExpiredSession ? (
                  <div className="absolute inset-0 bg-black/30 backdrop-blur-sm flex items-center justify-center">
                    <SessionExpiredNotification 
                      autoRedirectDelay={countdownTime}
                      from="/dashboard"
                    />
                  </div>
                ) : (
                  <div className="text-center text-muted-foreground">
                    <p>No notification displayed</p>
                    <p className="text-sm">Toggle the switch to preview</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </TabsContent>
        
        <TabsContent value="network">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <WifiOff className="h-5 w-5 text-destructive" />
                  <span>Network Error Handling</span>
                </CardTitle>
                <CardDescription>
                  When network connectivity issues occur, users are notified with options to retry.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-6">
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <Label htmlFor="show-network-error">Show Network Error Banner</Label>
                      <Switch 
                        id="show-network-error" 
                        checked={showNetworkError}
                        onCheckedChange={setShowNetworkError}
                      />
                    </div>
                    <p className="text-sm text-muted-foreground">
                      Toggle to demonstrate the network error notification.
                    </p>
                  </div>
                  
                  <div className="space-y-2">
                    <Label>Banner Position</Label>
                    <ToggleGroup 
                      type="single" 
                      value={errorPosition}
                      onValueChange={(value: 'top' | 'bottom') => {
                        if (value) setErrorPosition(value);
                      }}
                    >
                      <ToggleGroupItem value="top">Top</ToggleGroupItem>
                      <ToggleGroupItem value="bottom">Bottom</ToggleGroupItem>
                    </ToggleGroup>
                    <p className="text-sm text-muted-foreground">
                      Control where the error banner appears on the screen.
                    </p>
                  </div>
                </div>
              </CardContent>
              <CardFooter>
                <Button 
                  onClick={() => setShowNetworkError(!showNetworkError)}
                  variant={showNetworkError ? "destructive" : "default"}
                >
                  {showNetworkError ? "Hide Banner" : "Show Network Error"}
                </Button>
              </CardFooter>
            </Card>
            
            <Card>
              <CardHeader>
                <CardTitle>Preview</CardTitle>
                <CardDescription>
                  This is how the network error banner will appear when connectivity issues occur.
                </CardDescription>
              </CardHeader>
              <CardContent className="min-h-[300px] bg-muted/30 rounded-md relative overflow-hidden">
                <div className="absolute inset-0 flex flex-col">
                  {showNetworkError && errorPosition === 'top' && (
                    <NetworkErrorBanner 
                      position="top"
                      onRetry={() => setShowNetworkError(false)}
                    />
                  )}
                  
                  <div className="flex-1 flex items-center justify-center">
                    {!showNetworkError && (
                      <div className="text-center text-muted-foreground">
                        <p>No banner displayed</p>
                        <p className="text-sm">Toggle the switch to preview</p>
                      </div>
                    )}
                  </div>
                  
                  {showNetworkError && errorPosition === 'bottom' && (
                    <NetworkErrorBanner 
                      position="bottom"
                      onRetry={() => setShowNetworkError(false)}
                    />
                  )}
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
      
      <div className="bg-muted/30 p-6 rounded-lg border mb-8">
        <h2 className="text-lg font-medium mb-3 flex items-center gap-2">
          <Info className="h-5 w-5 text-blue-500" />
          <span>Implementation Details</span>
        </h2>
        
        <div className="space-y-4 text-sm">
          <p>
            These components are designed to handle common edge cases that can affect user experience:
          </p>
          
          <ul className="list-disc list-inside space-y-2 pl-4">
            <li>
              <strong>Session Expiration:</strong> When a user's JWT or session token expires, they'll 
              see a clear notification explaining what happened with a prompt to log in again.
            </li>
            <li>
              <strong>Network Errors:</strong> When the application can't connect to the backend API, 
              users are notified with options to retry the connection.
            </li>
            <li>
              <strong>Automatic Monitoring:</strong> The SessionMonitorProvider watches for 401 errors 
              from API calls and network connectivity issues, showing appropriate UI feedback.
            </li>
            <li>
              <strong>Accessibility:</strong> All notifications include proper ARIA attributes and 
              screen reader announcements for users with assistive technologies.
            </li>
          </ul>
          
          <p>
            To use these components in your application, wrap your root layout with the SessionMonitorProvider.
          </p>
        </div>
      </div>
    </div>
  );
}

// Wrap with provider for the demo
export default function EdgeCaseHandlingDemo() {
  return (
    <SessionMonitorProvider
      showSessionExpiredModal={false}
      showNetworkErrorBanner={false}
    >
      <EdgeCaseDemo />
    </SessionMonitorProvider>
  );
} 