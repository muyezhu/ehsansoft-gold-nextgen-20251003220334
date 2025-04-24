"use client";

import { useState, useEffect } from 'react';
import { addDays, isBefore, isValid, format } from 'date-fns';
import { DatePicker } from './date-picker';
import { ChevronLeft, ChevronRight } from 'lucide-react';

export interface DateRangePickerProps {
  startDate: Date | null;
  endDate: Date | null;
  onStartDateChange: (date: Date | null) => void;
  onEndDateChange: (date: Date | null) => void;
  minDate?: Date;
  maxDate?: Date;
  startPlaceholder?: string;
  endPlaceholder?: string;
  className?: string;
  isRtl?: boolean;
  disabled?: boolean;
  presets?: {
    label: string;
    startDate: Date | null;
    endDate: Date | null;
  }[];
  showPresets?: boolean;
}

export function DateRangePicker({
  startDate,
  endDate,
  onStartDateChange,
  onEndDateChange,
  minDate,
  maxDate,
  startPlaceholder = 'تاریخ شروع',
  endPlaceholder = 'تاریخ پایان',
  className = '',
  isRtl = true,
  disabled = false,
  presets = [],
  showPresets = true
}: DateRangePickerProps) {
  // State for keeping track of dates before committing
  const [localStartDate, setLocalStartDate] = useState<Date | null>(startDate);
  const [localEndDate, setLocalEndDate] = useState<Date | null>(endDate);
  
  // Update local state when props change
  useEffect(() => {
    setLocalStartDate(startDate);
    setLocalEndDate(endDate);
  }, [startDate, endDate]);
  
  // Handle start date change
  const handleStartDateChange = (date: Date | null) => {
    setLocalStartDate(date);
    
    // If end date exists and is before the new start date, adjust it
    if (date && localEndDate && isBefore(localEndDate, date)) {
      setLocalEndDate(date);
      onEndDateChange(date);
    }
    
    onStartDateChange(date);
  };
  
  // Handle end date change
  const handleEndDateChange = (date: Date | null) => {
    setLocalEndDate(date);
    
    // If start date doesn't exist but end date is selected, set start date to today
    if (date && !localStartDate) {
      const today = new Date();
      setLocalStartDate(today);
      onStartDateChange(today);
    }
    
    // If start date exists and is after the new end date, adjust it
    if (date && localStartDate && isBefore(date, localStartDate)) {
      setLocalStartDate(date);
      onStartDateChange(date);
    }
    
    onEndDateChange(date);
  };
  
  // Helper function to add a specified number of days to the current date
  const getRelativeDate = (days: number): Date => {
    return addDays(new Date(), days);
  };
  
  // Format date helper
  const formatDateString = (date: Date | null): string => {
    if (!date || !isValid(date)) return '';
    return format(date, 'yyyy/MM/dd');
  };
  
  // Default presets if none provided
  const defaultPresets = [
    {
      label: 'امروز',
      startDate: new Date(),
      endDate: new Date()
    },
    {
      label: 'هفته جاری',
      startDate: getRelativeDate(-7),
      endDate: new Date()
    },
    {
      label: 'ماه جاری',
      startDate: getRelativeDate(-30),
      endDate: new Date()
    },
    {
      label: 'سه ماه اخیر',
      startDate: getRelativeDate(-90),
      endDate: new Date()
    }
  ];
  
  // Use provided presets or defaults
  const datePresets = presets.length > 0 ? presets : defaultPresets;
  
  // Apply a preset
  const applyPreset = (startDate: Date | null, endDate: Date | null) => {
    setLocalStartDate(startDate);
    setLocalEndDate(endDate);
    onStartDateChange(startDate);
    onEndDateChange(endDate);
  };
  
  return (
    <div className={`${className}`}>
      <div className={`flex flex-col md:flex-row gap-4 ${isRtl ? 'md:flex-row-reverse' : ''}`}>
        {/* Start Date */}
        <div className="flex-1">
          <DatePicker
            value={localStartDate}
            onChange={handleStartDateChange}
            placeholder={startPlaceholder}
            minDate={minDate}
            maxDate={localEndDate || maxDate}
            isRtl={isRtl}
            disabled={disabled}
            className="w-full"
          />
        </div>
        
        {/* Separator */}
        <div className="flex items-center justify-center">
          {isRtl ? <ChevronLeft className="hidden md:block" /> : <ChevronRight className="hidden md:block" />}
        </div>
        
        {/* End Date */}
        <div className="flex-1">
          <DatePicker
            value={localEndDate}
            onChange={handleEndDateChange}
            placeholder={endPlaceholder}
            minDate={localStartDate || minDate}
            maxDate={maxDate}
            isRtl={isRtl}
            disabled={disabled}
            className="w-full"
          />
        </div>
      </div>
      
      {/* Date range presets */}
      {showPresets && (
        <div className={`mt-4 flex flex-wrap gap-2 ${isRtl ? 'justify-end' : 'justify-start'}`}>
          {datePresets.map((preset, index) => (
            <button
              key={index}
              type="button"
              onClick={() => applyPreset(preset.startDate, preset.endDate)}
              disabled={disabled}
              className={`
                px-3 py-1 text-sm rounded-md border
                ${disabled ? 'bg-gray-100 text-gray-400 cursor-not-allowed' : 'hover:bg-gray-100'}
                ${
                  localStartDate && 
                  localEndDate && 
                  preset.startDate && 
                  preset.endDate && 
                  formatDateString(localStartDate) === formatDateString(preset.startDate) && 
                  formatDateString(localEndDate) === formatDateString(preset.endDate)
                    ? 'bg-primary/10 border-primary/20 text-primary'
                    : 'bg-white border-gray-200 text-gray-700'
                }
              `}
            >
              {preset.label}
            </button>
          ))}
        </div>
      )}
      
      {/* Display selected range (optional) */}
      {localStartDate && localEndDate && (
        <div className={`mt-2 text-sm text-gray-500 ${isRtl ? 'text-right' : 'text-left'}`}>
          {isValid(localStartDate) && isValid(localEndDate) ? (
            <>
              {formatDateString(localStartDate)} تا {formatDateString(localEndDate)}
            </>
          ) : null}
        </div>
      )}
    </div>
  );
} 