'use client';

import { useState, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Copy, Download, Printer, Save, Check, Info, AlertTriangle } from 'lucide-react';
import { useToast } from '@/components/ui/use-toast';

interface RecoveryCodesProps {
  codes: string[];
  onDone: () => void;
  onPrint?: () => void;
  onDownload?: () => void;
}

export function RecoveryCodes({ codes, onDone, onPrint, onDownload }: RecoveryCodesProps) {
  const { toast } = useToast();
  const [copiedAll, setCopiedAll] = useState(false);
  const [acknowledge, setAcknowledge] = useState(false);
  const printRef = useRef<HTMLDivElement>(null);

  // Copy recovery codes to clipboard
  const handleCopyAll = async () => {
    try {
      const textToCopy = codes.join('\n');
      await navigator.clipboard.writeText(textToCopy);
      setCopiedAll(true);
      toast({
        title: 'Copied to clipboard',
        description: 'Recovery codes have been copied to clipboard',
      });
      
      // Reset copied state after 2 seconds
      setTimeout(() => setCopiedAll(false), 2000);
    } catch (error) {
      toast({
        title: 'Failed to copy',
        description: 'Could not copy recovery codes to clipboard',
        variant: 'destructive',
      });
    }
  };

  // Handle code copying individually
  const handleCopyCode = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      toast({
        title: 'Copied',
        description: 'Recovery code copied to clipboard',
      });
    } catch (error) {
      toast({
        title: 'Failed to copy',
        description: 'Could not copy code to clipboard',
        variant: 'destructive',
      });
    }
  };

  // Download recovery codes as text file
  const handleDownload = () => {
    const textContent = `MelliGold Recovery Codes
Generated: ${new Date().toISOString().split('T')[0]}
IMPORTANT: Keep these codes safe and secure.

${codes.join('\n')}

Each code can only be used once. Store these codes in a secure place.
`;
    
    const blob = new Blob([textContent], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'melligold-recovery-codes.txt';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    
    if (onDownload) {
      onDownload();
    }
    
    toast({
      title: 'Downloaded',
      description: 'Recovery codes have been downloaded',
    });
  };

  // Print recovery codes
  const handlePrint = () => {
    if (printRef.current) {
      const printContents = printRef.current.innerHTML;
      const originalContents = document.body.innerHTML;
      
      const printStyles = `
        <style>
          body { font-family: Arial, sans-serif; }
          .recovery-print { max-width: 600px; margin: 0 auto; padding: 20px; }
          .recovery-print h1 { font-size: 24px; margin-bottom: 10px; }
          .recovery-print h2 { font-size: 18px; margin-top: 20px; margin-bottom: 10px; }
          .recovery-print p { margin-bottom: 15px; line-height: 1.5; }
          .recovery-code { font-family: monospace; padding: 10px; margin: 5px; border: 1px solid #ccc; background: #f5f5f5; display: inline-block; }
          .recovery-codes-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 10px; }
          .instructions { margin-top: 20px; border-top: 1px solid #ccc; padding-top: 15px; }
        </style>
      `;
      
      document.body.innerHTML = printStyles + '<div class="recovery-print">' + printContents + '</div>';
      window.print();
      document.body.innerHTML = originalContents;
      
      if (onPrint) {
        onPrint();
      }
    }
  };

  return (
    <Card className="w-full max-w-3xl mx-auto">
      <CardHeader>
        <CardTitle className="text-xl font-bold flex items-center gap-2">
          <Save className="h-5 w-5 text-primary" />
          Your Recovery Codes
        </CardTitle>
        <CardDescription>
          Store these recovery codes in a safe place. Each code can be used once to access your account if you lose your authentication device.
        </CardDescription>
      </CardHeader>
      
      <CardContent>
        <Alert variant="warning" className="mb-6">
          <AlertTriangle className="h-4 w-4" />
          <AlertTitle>Important</AlertTitle>
          <AlertDescription>
            <ul className="list-disc pl-5 space-y-1">
              <li>Keep these codes in a safe and accessible place.</li>
              <li>Each code can only be used once.</li>
              <li>These codes will not be shown again.</li>
              <li>If you lose access to your authentication device and recovery codes, you'll need to contact support.</li>
            </ul>
          </AlertDescription>
        </Alert>
        
        <div ref={printRef}>
          <h1 className="text-xl font-bold mb-4 hidden print:block">MelliGold Recovery Codes</h1>
          <p className="text-sm mb-4 hidden print:block">Generated: {new Date().toISOString().split('T')[0]}</p>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mb-6">
            {codes.map((code, index) => (
              <div 
                key={index} 
                className="font-mono text-base bg-muted/30 p-3 rounded-md flex items-center justify-between relative group"
              >
                <span>{code}</span>
                <button 
                  className="opacity-0 group-hover:opacity-100 transition-opacity absolute right-2 text-muted-foreground hover:text-foreground"
                  onClick={() => handleCopyCode(code)}
                >
                  <Copy className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
          
          <div className="hidden print:block instructions">
            <h2 className="font-bold">Instructions:</h2>
            <p>Use these recovery codes if you lose access to your authentication device. Each code can only be used once.</p>
            <p>If you use up all your recovery codes, you'll need to log in with your regular authentication method and generate new codes.</p>
          </div>
        </div>
        
        <div className="flex flex-col md:flex-row gap-3 mb-6 mt-4">
          <Button 
            variant="outline" 
            className="flex-1"
            onClick={handleCopyAll}
          >
            {copiedAll ? <Check className="h-4 w-4 mr-2" /> : <Copy className="h-4 w-4 mr-2" />}
            {copiedAll ? 'Copied' : 'Copy All'}
          </Button>
          
          <Button 
            variant="outline" 
            className="flex-1"
            onClick={handlePrint}
          >
            <Printer className="h-4 w-4 mr-2" />
            Print
          </Button>
          
          <Button 
            variant="outline" 
            className="flex-1"
            onClick={handleDownload}
          >
            <Download className="h-4 w-4 mr-2" />
            Download
          </Button>
        </div>
        
        <Alert className="mt-4 bg-muted/20">
          <Info className="h-4 w-4" />
          <AlertTitle>How to use recovery codes</AlertTitle>
          <AlertDescription>
            <p className="mb-2">
              If you can't access your authenticator app or phone number, you can use one of these recovery codes to verify your identity.
            </p>
            <p>
              Enter a recovery code when prompted for your two-factor authentication code. Each code can only be used once.
            </p>
          </AlertDescription>
        </Alert>
        
        <div className="flex items-center mt-6">
          <input 
            type="checkbox" 
            id="acknowledge" 
            checked={acknowledge}
            onChange={() => setAcknowledge(!acknowledge)}
            className="mr-2"
          />
          <label htmlFor="acknowledge" className="text-sm">
            I have saved these recovery codes in a safe place
          </label>
        </div>
      </CardContent>
      
      <CardFooter>
        <Button 
          onClick={onDone}
          disabled={!acknowledge}
          className="w-full"
        >
          Done
        </Button>
      </CardFooter>
    </Card>
  );
} 