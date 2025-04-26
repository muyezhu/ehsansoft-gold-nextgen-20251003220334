'use client';

import React from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { WidgetConfig, WidgetType } from '@/lib/dashboard/dashboard-context';

interface WidgetConfigModalProps {
  widget: WidgetConfig;
  open: boolean;
  onClose: () => void;
  onSave: (id: string, settings: Record<string, any>) => void;
}

export function WidgetConfigModal({ widget, open, onClose, onSave }: WidgetConfigModalProps) {
  const [settings, setSettings] = React.useState<Record<string, any>>(widget.settings || {});
  const [title, setTitle] = React.useState<string>(widget.title);

  const handleSave = () => {
    onSave(widget.id, { ...settings, title });
    onClose();
  };

  const renderWidgetSpecificSettings = () => {
    switch (widget.type as WidgetType) {
      case 'price-ticker':
        return (
          <div className="space-y-4">
            <div>
              <Label htmlFor="refreshInterval">Refresh Interval (seconds)</Label>
              <Input
                id="refreshInterval"
                type="number"
                value={settings.refreshInterval || 30}
                onChange={(e) => setSettings({ ...settings, refreshInterval: Number(e.target.value) })}
                min={5}
                max={300}
              />
            </div>
            <div>
              <Label>Currencies to Display</Label>
              <div className="mt-2 space-y-2">
                {['XAU', 'USD', 'EUR', 'GBP', 'IRR'].map((currency) => (
                  <div key={currency} className="flex items-center space-x-2">
                    <Switch
                      id={`currency-${currency}`}
                      checked={(settings.currencies || []).includes(currency)}
                      onCheckedChange={(checked) => {
                        const currencies = settings.currencies || [];
                        setSettings({
                          ...settings,
                          currencies: checked
                            ? [...currencies, currency]
                            : currencies.filter((c) => c !== currency),
                        });
                      }}
                    />
                    <Label htmlFor={`currency-${currency}`}>{currency}</Label>
                  </div>
                ))}
              </div>
            </div>
          </div>
        );

      case 'wallet-summary':
        return (
          <div className="space-y-4">
            <div className="flex items-center space-x-2">
              <Switch
                id="showChart"
                checked={settings.showChart !== false}
                onCheckedChange={(checked) => setSettings({ ...settings, showChart: checked })}
              />
              <Label htmlFor="showChart">Show Portfolio Chart</Label>
            </div>
            <div>
              <Label htmlFor="period">Default Time Period</Label>
              <Select 
                value={settings.period || '1w'} 
                onValueChange={(value) => setSettings({ ...settings, period: value })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select period" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="1d">1 Day</SelectItem>
                  <SelectItem value="1w">1 Week</SelectItem>
                  <SelectItem value="1m">1 Month</SelectItem>
                  <SelectItem value="3m">3 Months</SelectItem>
                  <SelectItem value="1y">1 Year</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        );

      case 'price-chart':
        return (
          <div className="space-y-4">
            <div>
              <Label htmlFor="symbol">Symbol</Label>
              <Select 
                value={settings.symbol || 'XAU/USD'} 
                onValueChange={(value) => setSettings({ ...settings, symbol: value })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select symbol" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="XAU/USD">Gold (XAU/USD)</SelectItem>
                  <SelectItem value="XAG/USD">Silver (XAG/USD)</SelectItem>
                  <SelectItem value="USD/IRR">USD/IRR</SelectItem>
                  <SelectItem value="EUR/IRR">EUR/IRR</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label htmlFor="period">Default Time Period</Label>
              <Select 
                value={settings.period || '1d'} 
                onValueChange={(value) => setSettings({ ...settings, period: value })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select period" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="1d">1 Day</SelectItem>
                  <SelectItem value="1w">1 Week</SelectItem>
                  <SelectItem value="1m">1 Month</SelectItem>
                  <SelectItem value="3m">3 Months</SelectItem>
                  <SelectItem value="1y">1 Year</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Technical Indicators</Label>
              <div className="mt-2 space-y-2">
                {['sma', 'ema', 'macd', 'rsi', 'volume'].map((indicator) => (
                  <div key={indicator} className="flex items-center space-x-2">
                    <Switch
                      id={`indicator-${indicator}`}
                      checked={(settings.indicators || []).includes(indicator)}
                      onCheckedChange={(checked) => {
                        const indicators = settings.indicators || [];
                        setSettings({
                          ...settings,
                          indicators: checked
                            ? [...indicators, indicator]
                            : indicators.filter((i) => i !== indicator),
                        });
                      }}
                    />
                    <Label htmlFor={`indicator-${indicator}`}>{indicator.toUpperCase()}</Label>
                  </div>
                ))}
              </div>
            </div>
          </div>
        );

      case 'recent-transactions':
        return (
          <div className="space-y-4">
            <div>
              <Label htmlFor="limit">Number of Transactions to Display</Label>
              <Input
                id="limit"
                type="number"
                value={settings.limit || 5}
                onChange={(e) => setSettings({ ...settings, limit: Number(e.target.value) })}
                min={1}
                max={20}
              />
            </div>
            <div className="flex items-center space-x-2">
              <Switch
                id="showFilters"
                checked={settings.showFilters !== false}
                onCheckedChange={(checked) => setSettings({ ...settings, showFilters: checked })}
              />
              <Label htmlFor="showFilters">Show Filtering Options</Label>
            </div>
          </div>
        );

      case 'market-overview':
      case 'news':
      case 'notifications':
      case 'favorites':
      case 'quick-actions':
      case 'chart':
        // Similar implementations for other widget types
        return (
          <div className="text-center py-4 text-muted-foreground">
            Configuration options for this widget type will be available soon.
          </div>
        );

      default:
        return (
          <div className="text-center py-4 text-muted-foreground">
            No configuration options available for this widget type.
          </div>
        );
    }
  };

  return (
    <Dialog open={open} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>Configure Widget</DialogTitle>
        </DialogHeader>
        
        <Tabs defaultValue="general" className="w-full">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="general">General</TabsTrigger>
            <TabsTrigger value="specific">Widget Settings</TabsTrigger>
          </TabsList>
          
          <TabsContent value="general" className="space-y-4 mt-4">
            <div>
              <Label htmlFor="title">Widget Title</Label>
              <Input
                id="title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Enter a title for this widget"
              />
            </div>
          </TabsContent>
          
          <TabsContent value="specific" className="mt-4">
            {renderWidgetSpecificSettings()}
          </TabsContent>
        </Tabs>

        <DialogFooter className="mt-4">
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button onClick={handleSave}>Save Changes</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
} 