"use client";

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';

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
  const [settings, setSettings] = useState<Record<string, any>>({
    ...currentSettings
  });

  // Update a setting field
  const updateSetting = (key: string, value: any) => {
    setSettings({
      ...settings,
      [key]: value
    });
  };

  const handleSave = () => {
    onSettingsUpdate(settings);
    onOpenChange(false);
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg p-6 w-full max-w-md">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-xl font-bold">تنظیمات ابزارک</h2>
          <Button 
            variant="ghost" 
            size="sm" 
            onClick={() => onOpenChange(false)}
          >
            بستن
          </Button>
        </div>

        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="title">عنوان</Label>
            <Input 
              id="title"
              value={settings.title || ''}
              onChange={(e) => updateSetting('title', e.target.value)}
              placeholder="عنوان ابزارک"
            />
          </div>
          
          <div className="flex items-center justify-between">
            <Label htmlFor="showHeader">نمایش هدر</Label>
            <Switch 
              id="showHeader"
              checked={settings.showHeader !== false}
              onCheckedChange={(checked) => updateSetting('showHeader', checked)}
            />
          </div>
          
          {/* Widget type specific settings */}
          {widgetType === 'goldChart' && (
            <div className="space-y-2">
              <Label>بازه زمانی</Label>
              <div className="flex space-x-2">
                <Button 
                  variant={settings.period === '1d' ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => updateSetting('period', '1d')}
                >
                  روزانه
                </Button>
                <Button 
                  variant={settings.period === '1w' ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => updateSetting('period', '1w')}
                >
                  هفتگی
                </Button>
                <Button 
                  variant={settings.period === '1m' ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => updateSetting('period', '1m')}
                >
                  ماهانه
                </Button>
              </div>
            </div>
          )}
        </div>

        <div className="flex justify-end mt-6 space-x-2">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            انصراف
          </Button>
          <Button onClick={handleSave}>
            ذخیره
          </Button>
        </div>
      </div>
    </div>
  );
}
