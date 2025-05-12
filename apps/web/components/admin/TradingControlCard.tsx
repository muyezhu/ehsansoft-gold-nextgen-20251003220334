import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { AlertCircle, ShieldAlert, ShieldCheck, Loader2, Calendar, AlertTriangle, Lock, DollarSign } from 'lucide-react';
import { useToast } from '@/components/ui/use-toast';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Input } from '@/components/ui/input';
import { Calendar as CalendarComponent } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { format } from 'date-fns';

interface TradingStatus {
  is_paused: boolean;
  paused_at?: string;
  paused_by?: string;
  reason?: string;
  auto_resume_at?: string;
  restriction_level?: string;
  max_order_amount?: number;
}

export function TradingControlCard({ className }: { className?: string }) {
  const [status, setStatus] = useState<TradingStatus | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [updating, setUpdating] = useState<boolean>(false);
  const [reason, setReason] = useState<string>('');
  const [restrictionLevel, setRestrictionLevel] = useState<string>('full');
  const [maxOrderAmount, setMaxOrderAmount] = useState<string>('10000');
  const [autoResumeDate, setAutoResumeDate] = useState<Date | undefined>(undefined);
  const [autoResumeTime, setAutoResumeTime] = useState<string>('');
  const { toast } = useToast();
  
  // Parse date from ISO string
  const parseISODate = (dateString?: string): Date | undefined => {
    if (!dateString) return undefined;
    try {
      return new Date(dateString);
    } catch (e) {
      return undefined;
    }
  };
  
  // Fetch current trading status
  useEffect(() => {
    async function fetchTradingStatus() {
      try {
        setLoading(true);
        const response = await fetch('/api/admin/trading/status');
        
        if (!response.ok) {
          throw new Error(`Failed to fetch trading status: ${response.status}`);
        }
        
        const data = await response.json();
        setStatus(data);
        
        // Populate form fields from status
        if (data.is_paused) {
          if (data.reason) {
            setReason(data.reason);
          }
          
          if (data.restriction_level) {
            setRestrictionLevel(data.restriction_level);
          }
          
          if (data.max_order_amount) {
            setMaxOrderAmount(data.max_order_amount.toString());
          }
          
          if (data.auto_resume_at) {
            const date = parseISODate(data.auto_resume_at);
            if (date) {
              setAutoResumeDate(date);
              setAutoResumeTime(
                `${date.getHours().toString().padStart(2, '0')}:${date.getMinutes().toString().padStart(2, '0')}`
              );
            }
          }
        }
      } catch (error) {
        console.error('Error fetching trading status:', error);
        toast({
          title: "Error",
          description: "Failed to load trading status",
          variant: "destructive"
        });
      } finally {
        setLoading(false);
      }
    }
    
    fetchTradingStatus();
  }, [toast]);
  
  // Handle toggle trading status
  const handleToggleTrading = async () => {
    if (!status) return;
    
    try {
      setUpdating(true);
      
      // If we're pausing trading, ensure we have a reason
      const newIsPaused = !status.is_paused;
      
      // Only require reason when pausing
      if (newIsPaused && !reason.trim()) {
        toast({
          title: "Error",
          description: "Please provide a reason for pausing trading",
          variant: "destructive"
        });
        return;
      }
      
      // Prepare request data
      const requestData: any = {
        is_paused: newIsPaused,
      };
      
      if (newIsPaused) {
        requestData.reason = reason;
        requestData.restriction_level = restrictionLevel;
        
        // Add max order amount for amount_limited restriction level
        if (restrictionLevel === 'amount_limited') {
          const amount = parseFloat(maxOrderAmount);
          if (isNaN(amount) || amount <= 0) {
            toast({
              title: "Error",
              description: "Please enter a valid maximum order amount",
              variant: "destructive"
            });
            return;
          }
          requestData.max_order_amount = amount;
        }
        
        // Add auto-resume timestamp if set
        if (autoResumeDate && autoResumeTime) {
          try {
            const [hours, minutes] = autoResumeTime.split(':').map(Number);
            const resumeDate = new Date(autoResumeDate);
            resumeDate.setHours(hours, minutes, 0, 0);
            
            // Ensure auto-resume date is in the future
            if (resumeDate <= new Date()) {
              toast({
                title: "Error",
                description: "Auto-resume time must be in the future",
                variant: "destructive"
              });
              return;
            }
            
            requestData.auto_resume_at = resumeDate.toISOString();
          } catch (e) {
            toast({
              title: "Error",
              description: "Invalid auto-resume date or time format",
              variant: "destructive"
            });
            return;
          }
        }
      }
      
      const response = await fetch('/api/admin/trading/status', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(requestData)
      });
      
      if (!response.ok) {
        throw new Error(`Failed to update trading status: ${response.status}`);
      }
      
      const data = await response.json();
      setStatus(data);
      
      toast({
        title: "Success",
        description: `Trading has been ${newIsPaused ? 'paused' : 'resumed'} successfully`,
        variant: "default"
      });
      
      // Clear fields if trading is resumed
      if (!newIsPaused) {
        setReason('');
        setAutoResumeDate(undefined);
        setAutoResumeTime('');
      }
    } catch (error) {
      console.error('Error updating trading status:', error);
      toast({
        title: "Error",
        description: "Failed to update trading status",
        variant: "destructive"
      });
    } finally {
      setUpdating(false);
    }
  };
  
  if (loading) {
    return (
      <Card className={className}>
        <CardHeader>
          <CardTitle>Trading Control</CardTitle>
          <CardDescription>Pause or resume trading on the platform</CardDescription>
        </CardHeader>
        <CardContent className="flex justify-center items-center py-8">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </CardContent>
      </Card>
    );
  }
  
  return (
    <Card className={className}>
      <CardHeader>
        <CardTitle>Trading Control</CardTitle>
        <CardDescription>Pause or resume trading on the platform</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex flex-col space-y-1">
              <Label htmlFor="trading-toggle" className="text-base font-medium">
                Trading Status
              </Label>
              <span className="text-sm text-muted-foreground">
                {status?.is_paused 
                  ? "Trading is currently paused" 
                  : "Trading is currently active"}
              </span>
            </div>
            <div className="flex items-center gap-2">
              {status?.is_paused ? (
                <ShieldAlert className="h-5 w-5 text-destructive" />
              ) : (
                <ShieldCheck className="h-5 w-5 text-green-500" />
              )}
              <Switch
                id="trading-toggle"
                checked={!status?.is_paused}
                disabled={updating}
                onCheckedChange={handleToggleTrading}
              />
            </div>
          </div>
          
          {status?.is_paused && (
            <div className="space-y-4">
              {status.paused_at && (
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <AlertCircle className="h-4 w-4" />
                  <span>
                    Paused at: {new Date(status.paused_at).toLocaleString()}
                  </span>
                </div>
              )}
              
              {status.auto_resume_at && (
                <div className="flex items-center gap-2 text-sm text-green-600">
                  <Calendar className="h-4 w-4" />
                  <span>
                    Auto-resume scheduled for: {new Date(status.auto_resume_at).toLocaleString()}
                  </span>
                </div>
              )}
              
              {status.restriction_level && status.restriction_level !== 'full' && (
                <div className="flex items-center gap-2 text-sm text-amber-600">
                  {status.restriction_level === 'read_only' ? (
                    <Lock className="h-4 w-4" />
                  ) : (
                    <DollarSign className="h-4 w-4" />
                  )}
                  <span>
                    Restriction level: {status.restriction_level === 'read_only' 
                      ? 'Read-only mode' 
                      : `Limited to orders below ${status.max_order_amount} IRT`}
                  </span>
                </div>
              )}
              
              <Tabs defaultValue="reason">
                <TabsList className="grid w-full grid-cols-3">
                  <TabsTrigger value="reason">Reason</TabsTrigger>
                  <TabsTrigger value="restrictions">Restrictions</TabsTrigger>
                  <TabsTrigger value="auto-resume">Auto-Resume</TabsTrigger>
                </TabsList>
                
                <TabsContent value="reason" className="pt-4">
                  <div className="space-y-2">
                    <Label htmlFor="reason">Reason for pausing trading</Label>
                    <Textarea
                      id="reason"
                      placeholder="Enter reason for pausing trading..."
                      value={reason}
                      onChange={(e) => setReason(e.target.value)}
                      disabled={updating}
                      className="min-h-[80px]"
                    />
                  </div>
                </TabsContent>
                
                <TabsContent value="restrictions" className="pt-4">
                  <div className="space-y-4">
                    <div>
                      <Label className="mb-2 block">Restriction Level</Label>
                      <RadioGroup 
                        value={restrictionLevel} 
                        onValueChange={setRestrictionLevel}
                        className="flex flex-col space-y-2 pt-2"
                      >
                        <div className="flex items-center space-x-2">
                          <RadioGroupItem value="full" id="full" />
                          <Label htmlFor="full" className="cursor-pointer">Full pause (no orders)</Label>
                        </div>
                        <div className="flex items-center space-x-2">
                          <RadioGroupItem value="read_only" id="read_only" />
                          <Label htmlFor="read_only" className="cursor-pointer">Read-only mode</Label>
                        </div>
                        <div className="flex items-center space-x-2">
                          <RadioGroupItem value="amount_limited" id="amount_limited" />
                          <Label htmlFor="amount_limited" className="cursor-pointer">Limit by amount</Label>
                        </div>
                      </RadioGroup>
                    </div>
                    
                    {restrictionLevel === 'amount_limited' && (
                      <div className="space-y-2">
                        <Label htmlFor="max-amount">Maximum Order Amount (IRT)</Label>
                        <Input
                          id="max-amount"
                          type="number"
                          placeholder="10000"
                          value={maxOrderAmount}
                          onChange={(e) => setMaxOrderAmount(e.target.value)}
                          disabled={updating || restrictionLevel !== 'amount_limited'}
                          className="w-full"
                        />
                      </div>
                    )}
                  </div>
                </TabsContent>
                
                <TabsContent value="auto-resume" className="pt-4">
                  <div className="space-y-4">
                    <div className="space-y-2">
                      <Label className="block">Auto-Resume Date</Label>
                      <Popover>
                        <PopoverTrigger asChild>
                          <Button
                            variant="outline"
                            className="w-full justify-start text-left"
                            disabled={updating}
                          >
                            <Calendar className="mr-2 h-4 w-4" />
                            {autoResumeDate ? format(autoResumeDate, 'PPP') : 'Select a date'}
                          </Button>
                        </PopoverTrigger>
                        <PopoverContent className="w-auto p-0">
                          <CalendarComponent
                            mode="single"
                            selected={autoResumeDate}
                            onSelect={setAutoResumeDate}
                            initialFocus
                            disabled={(date) => date < new Date()}
                          />
                        </PopoverContent>
                      </Popover>
                    </div>
                    
                    <div className="space-y-2">
                      <Label htmlFor="auto-resume-time">Auto-Resume Time</Label>
                      <Input
                        id="auto-resume-time"
                        type="time"
                        value={autoResumeTime}
                        onChange={(e) => setAutoResumeTime(e.target.value)}
                        disabled={updating || !autoResumeDate}
                        className="w-full"
                      />
                    </div>
                    
                    {autoResumeDate && autoResumeTime && (
                      <div className="rounded-md bg-muted p-2 text-sm">
                        <div className="flex items-center gap-2">
                          <Calendar className="h-4 w-4 text-muted-foreground" />
                          <span>
                            Trading will automatically resume on {format(autoResumeDate, 'PPP')} at {autoResumeTime}
                          </span>
                        </div>
                      </div>
                    )}
                  </div>
                </TabsContent>
              </Tabs>
            </div>
          )}
        </div>
      </CardContent>
      <CardFooter>
        <Button 
          className="w-full" 
          onClick={handleToggleTrading}
          disabled={updating}
          variant={status?.is_paused ? "default" : "destructive"}
        >
          {updating && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          {status?.is_paused ? "Resume Trading" : "Pause Trading"}
        </Button>
      </CardFooter>
    </Card>
  );
} 