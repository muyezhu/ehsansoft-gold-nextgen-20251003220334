'use client';

import { useState } from 'react';
import Image from 'next/image';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { Copy, Check, Eye, EyeOff, QrCode, Smartphone } from 'lucide-react';
import { useToast } from '@/components/ui/use-toast';

export interface AuthenticatorQRCodeProps {
  secretKey: string;
  qrCodeUrl: string;
  accountName?: string;
  issuer?: string;
}

export function AuthenticatorQRCode({
  secretKey,
  qrCodeUrl,
  accountName = 'your account',
  issuer = 'MelliGold',
}: AuthenticatorQRCodeProps) {
  const { toast } = useToast();
  const [copied, setCopied] = useState(false);
  const [showSecret, setShowSecret] = useState(false);

  const handleCopySecret = async () => {
    try {
      await navigator.clipboard.writeText(secretKey);
      setCopied(true);
      toast({
        title: 'Copied!',
        description: 'Secret key copied to clipboard',
      });
      
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      toast({
        title: 'Failed to copy',
        description: 'Please copy the code manually',
        variant: 'destructive',
      });
    }
  };

  const toggleSecretVisibility = () => {
    setShowSecret(!showSecret);
  };

  return (
    <Card className="border-none shadow-none">
      <CardContent className="p-0">
        <Tabs defaultValue="qrcode" className="w-full">
          <TabsList className="grid w-full grid-cols-2 mb-4">
            <TabsTrigger value="qrcode">
              <QrCode className="mr-2 h-4 w-4" />
              QR Code
            </TabsTrigger>
            <TabsTrigger value="manual">
              <Smartphone className="mr-2 h-4 w-4" />
              Manual Entry
            </TabsTrigger>
          </TabsList>
          
          <TabsContent value="qrcode" className="space-y-4">
            <div className="flex justify-center mb-2">
              <div className="border rounded-md p-2 bg-white dark:bg-gray-800">
                {qrCodeUrl ? (
                  <Image
                    src={qrCodeUrl}
                    alt="QR Code for authenticator app"
                    width={200}
                    height={200}
                    className="mx-auto"
                  />
                ) : (
                  <div className="w-[200px] h-[200px] flex items-center justify-center bg-gray-100 dark:bg-gray-700">
                    <p className="text-sm text-gray-500 dark:text-gray-400 text-center">
                      QR code not available
                    </p>
                  </div>
                )}
              </div>
            </div>
            
            <Alert className="bg-primary/10 border-primary/20">
              <AlertDescription>
                Open your authenticator app and scan this QR code to add {issuer} ({accountName}).
              </AlertDescription>
            </Alert>
          </TabsContent>
          
          <TabsContent value="manual" className="space-y-4">
            <div className="space-y-2">
              <div className="grid gap-2">
                <div className="grid grid-cols-3 gap-2">
                  <div className="col-span-1">
                    <p className="text-sm font-medium">Account:</p>
                  </div>
                  <div className="col-span-2">
                    <p className="text-sm">{accountName}</p>
                  </div>
                </div>
                
                <div className="grid grid-cols-3 gap-2">
                  <div className="col-span-1">
                    <p className="text-sm font-medium">Key:</p>
                  </div>
                  <div className="col-span-2">
                    <div className="flex items-center space-x-2">
                      <Input
                        type={showSecret ? "text" : "password"}
                        value={secretKey}
                        readOnly
                        className="font-mono text-sm"
                      />
                      <Button 
                        size="icon" 
                        variant="outline" 
                        onClick={toggleSecretVisibility}
                        title={showSecret ? "Hide secret key" : "Show secret key"}
                      >
                        {showSecret ? (
                          <EyeOff className="h-4 w-4" />
                        ) : (
                          <Eye className="h-4 w-4" />
                        )}
                      </Button>
                      <Button 
                        size="icon" 
                        variant="outline" 
                        onClick={handleCopySecret}
                        title="Copy to clipboard"
                      >
                        {copied ? (
                          <Check className="h-4 w-4 text-green-500" />
                        ) : (
                          <Copy className="h-4 w-4" />
                        )}
                      </Button>
                    </div>
                  </div>
                </div>
                
                <div className="grid grid-cols-3 gap-2">
                  <div className="col-span-1">
                    <p className="text-sm font-medium">Type:</p>
                  </div>
                  <div className="col-span-2">
                    <p className="text-sm">Time-based (TOTP)</p>
                  </div>
                </div>
              </div>
            </div>
            
            <Alert className="bg-primary/10 border-primary/20">
              <AlertDescription>
                Open your authenticator app, add a new account, and enter these details manually.
              </AlertDescription>
            </Alert>
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
} 