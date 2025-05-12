'use client';

import { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Switch } from '@/components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Slider } from '@/components/ui/slider';
import { ColorCircle, Palette, LayoutGrid, Eye, EyeOff, RotateCcw } from 'lucide-react';

interface WidgetSettingsProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  widgetId: string;
  widgetType: string;
  currentSettings: Record<string, any>;
  onSettingsUpdate: (settings: Record<string, any>) => void;
}

export function WidgetSettings({ 
  open, 
  onOpenChange, 
  widgetId, 
  widgetType, 
  currentSettings,
  onSettingsUpdate 
}: WidgetSettingsProps) {
  const [settings, setSettings] = useState<Record<string, any>>(currentSettings || {});
  
  // Get widget-specific settings based on the widget type
  const getWidgetSpecificSettings = () => {
    switch (widgetType) {
      case 'goldChart':
        return (
          <div className="space-y-4 pt-4">
            <div className="flex items-center justify-between">
              <Label htmlFor="showVolume">نمایش حجم معاملات</Label>
              <Switch 
                id="showVolume"
                checked={settings.showVolume || false}
                onCheckedChange={(checked) => updateSetting('showVolume', checked)}
              />
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="chartStyle">سبک نمودار</Label>
              <Select 
                value={settings.chartStyle || 'line'} 
                onValueChange={(value) => updateSetting('chartStyle', value)}
              >
                <SelectTrigger id="chartStyle">
                  <SelectValue placeholder="انتخاب سبک نمودار" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="line">خطی</SelectItem>
                  <SelectItem value="area">سطح</SelectItem>
                  <SelectItem value="candle">شمعی</SelectItem>
                </SelectContent>
              </Select>
            </div>
            
            <div className="space-y-2">
              <Label>بازه زمانی پیش‌فرض</Label>
              <div className="flex space-x-2">
                <Button 
                  variant={settings.defaultTimeframe === 'day' ? 'default' : 'outline'} 
                  size="sm"
                  className="flex-1"
                  onClick={() => updateSetting('defaultTimeframe', 'day')}
                >
                  روزانه
                </Button>
                <Button 
                  variant={settings.defaultTimeframe === 'week' ? 'default' : 'outline'} 
                  size="sm"
                  className="flex-1"
                  onClick={() => updateSetting('defaultTimeframe', 'week')}
                >
                  هفتگی
                </Button>
                <Button 
                  variant={settings.defaultTimeframe === 'month' ? 'default' : 'outline'} 
                  size="sm"
                  className="flex-1"
                  onClick={() => updateSetting('defaultTimeframe', 'month')}
                >
                  ماهانه
                </Button>
              </div>
            </div>
          </div>
        );
      
      case 'irtWallet':
      case 'goldWallet':
        return (
          <div className="space-y-4 pt-4">
            <div className="flex items-center justify-between">
              <Label htmlFor="showGraph">نمایش روند تغییرات</Label>
              <Switch 
                id="showGraph"
                checked={settings.showGraph || false}
                onCheckedChange={(checked) => updateSetting('showGraph', checked)}
              />
            </div>
            
            <div className="flex items-center justify-between">
              <Label htmlFor="showActions">نمایش دکمه‌های عملیات</Label>
              <Switch 
                id="showActions"
                checked={settings.showActions || false}
                onCheckedChange={(checked) => updateSetting('showActions', checked)}
              />
            </div>
          </div>
        );
      
      case 'quickActions':
        return (
          <div className="space-y-4 pt-4">
            <div className="space-y-2">
              <Label>دکمه‌های میانبر</Label>
              <div className="grid grid-cols-2 gap-2">
                <div className="flex items-center space-x-2">
                  <Switch 
                    id="showBuy"
                    checked={settings.actions?.includes('buy') || false}
                    onCheckedChange={(checked) => toggleAction('buy', checked)}
                  />
                  <Label htmlFor="showBuy">خرید سریع</Label>
                </div>
                <div className="flex items-center space-x-2">
                  <Switch 
                    id="showSell"
                    checked={settings.actions?.includes('sell') || false}
                    onCheckedChange={(checked) => toggleAction('sell', checked)}
                  />
                  <Label htmlFor="showSell">فروش</Label>
                </div>
                <div className="flex items-center space-x-2">
                  <Switch 
                    id="showDeposit"
                    checked={settings.actions?.includes('deposit') || false}
                    onCheckedChange={(checked) => toggleAction('deposit', checked)}
                  />
                  <Label htmlFor="showDeposit">افزایش موجودی</Label>
                </div>
                <div className="flex items-center space-x-2">
                  <Switch 
                    id="showWithdraw"
                    checked={settings.actions?.includes('withdraw') || false}
                    onCheckedChange={(checked) => toggleAction('withdraw', checked)}
                  />
                  <Label htmlFor="showWithdraw">برداشت</Label>
                </div>
                <div className="flex items-center space-x-2">
                  <Switch 
                    id="showGift"
                    checked={settings.actions?.includes('gift') || false}
                    onCheckedChange={(checked) => toggleAction('gift', checked)}
                  />
                  <Label htmlFor="showGift">کارت هدیه</Label>
                </div>
                <div className="flex items-center space-x-2">
                  <Switch 
                    id="showChart"
                    checked={settings.actions?.includes('chart') || false}
                    onCheckedChange={(checked) => toggleAction('chart', checked)}
                  />
                  <Label htmlFor="showChart">نمودار قیمت</Label>
                </div>
              </div>
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="columns">تعداد ستون‌ها</Label>
              <Select 
                value={settings.columns?.toString() || '4'} 
                onValueChange={(value) => updateSetting('columns', parseInt(value))}
              >
                <SelectTrigger id="columns">
                  <SelectValue placeholder="تعداد ستون‌ها" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="2">۲ ستون</SelectItem>
                  <SelectItem value="3">۳ ستون</SelectItem>
                  <SelectItem value="4">۴ ستون</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        );
      
      // Add other widget-specific settings as needed
      
      default:
        return (
          <div className="text-center py-6 text-muted-foreground">
            <p>تنظیمات خاصی برای این ابزارک وجود ندارد</p>
          </div>
        );
    }
  };
  
  const updateSetting = (key: string, value: any) => {
    setSettings(prev => ({
      ...prev,
      [key]: value
    }));
  };
  
  const toggleAction = (action: string, enabled: boolean) => {
    const currentActions = settings.actions || [];
    let newActions;
    
    if (enabled) {
      newActions = [...currentActions, action];
    } else {
      newActions = currentActions.filter((a: string) => a !== action);
    }
    
    updateSetting('actions', newActions);
  };
  
  const handleSave = () => {
    onSettingsUpdate(settings);
    onOpenChange(false);
  };
  
  const handleReset = () => {
    setSettings({});
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>تنظیمات ابزارک</DialogTitle>
        </DialogHeader>
        
        <Tabs defaultValue="specific">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="specific">تنظیمات ابزارک</TabsTrigger>
            <TabsTrigger value="appearance">ظاهر</TabsTrigger>
            <TabsTrigger value="general">عمومی</TabsTrigger>
          </TabsList>
          
          <TabsContent value="specific" className="py-2">
            {getWidgetSpecificSettings()}
          </TabsContent>
          
          <TabsContent value="appearance" className="space-y-4 py-2">
            <div className="space-y-2">
              <Label htmlFor="backgroundColor">رنگ پس‌زمینه</Label>
              <div className="grid grid-cols-6 gap-2">
                {['bg-white', 'bg-slate-50', 'bg-gray-50', 'bg-blue-50', 'bg-green-50', 'bg-yellow-50'].map((color) => (
                  <button
                    key={color}
                    className={`w-8 h-8 rounded-full ${color} border ${settings.backgroundColor === color ? 'ring-2 ring-primary ring-offset-2' : 'border-gray-200'}`}
                    onClick={() => updateSetting('backgroundColor', color)}
                  />
                ))}
              </div>
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="borderRadius">گردی گوشه‌ها</Label>
              <Slider
                id="borderRadius"
                defaultValue={[settings.borderRadius || 8]}
                max={16}
                step={2}
                onValueChange={(values) => updateSetting('borderRadius', values[0])}
              />
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="shadow">سایه</Label>
              <Select 
                value={settings.shadow || 'md'} 
                onValueChange={(value) => updateSetting('shadow', value)}
              >
                <SelectTrigger id="shadow">
                  <SelectValue placeholder="انتخاب سایه" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">بدون سایه</SelectItem>
                  <SelectItem value="sm">کوچک</SelectItem>
                  <SelectItem value="md">متوسط</SelectItem>
                  <SelectItem value="lg">بزرگ</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </TabsContent>
          
          <TabsContent value="general" className="space-y-4 py-2">
            <div className="space-y-2">
              <Label htmlFor="title">عنوان نمایشی</Label>
              <Input
                id="title"
                value={settings.title || ''}
                onChange={(e) => updateSetting('title', e.target.value)}
                placeholder="عنوان نمایشی ابزارک"
              />
            </div>
            
            <div className="flex items-center justify-between">
              <Label htmlFor="showHeader">نمایش عنوان</Label>
              <Switch 
                id="showHeader"
                checked={settings.showHeader !== false} // Default to true
                onCheckedChange={(checked) => updateSetting('showHeader', checked)}
              />
            </div>
            
            <div className="flex items-center justify-between">
              <Label htmlFor="isVisible">قابل مشاهده</Label>
              <Switch 
                id="isVisible"
                checked={settings.isVisible !== false} // Default to true
                onCheckedChange={(checked) => updateSetting('isVisible', checked)}
              />
            </div>
          </TabsContent>
        </Tabs>
        
        <DialogFooter className="flex justify-between">
          <Button variant="outline" onClick={handleReset} className="flex items-center">
            <RotateCcw className="mr-2 h-4 w-4" />
            بازنشانی
          </Button>
          <div className="space-x-2">
            <Button variant="outline" onClick={() => onOpenChange(false)}>
              انصراف
            </Button>
            <Button onClick={handleSave}>
              ذخیره تنظیمات
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
} 