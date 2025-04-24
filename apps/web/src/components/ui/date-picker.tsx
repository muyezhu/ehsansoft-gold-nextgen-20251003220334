"use client";

import { useState, useEffect } from 'react';
import { format, isValid, parse, addMonths, subMonths, setDate, eachDayOfInterval, startOfMonth, endOfMonth, isSameMonth, isSameDay } from 'date-fns';
import { faIR } from 'date-fns/locale';
import { Calendar, ChevronLeft, ChevronRight, X } from 'lucide-react';

export interface DatePickerProps {
  value?: Date | string | null;
  onChange: (date: Date | null) => void;
  placeholder?: string;
  className?: string;
  format?: string;
  showClearButton?: boolean;
  minDate?: Date;
  maxDate?: Date;
  isRtl?: boolean;
  disabled?: boolean;
  usePortal?: boolean;
}

export function DatePicker({
  value,
  onChange,
  placeholder = 'انتخاب تاریخ',
  className = '',
  format: formatString = 'yyyy/MM/dd',
  showClearButton = true,
  minDate,
  maxDate,
  isRtl = true,
  disabled = false,
  usePortal = false
}: DatePickerProps) {
  // Parse initial value if it's a string
  const initialDate = value ? (typeof value === 'string' ? parse(value, formatString, new Date()) : value) : null;
  
  // State
  const [selectedDate, setSelectedDate] = useState<Date | null>(initialDate);
  const [inputValue, setInputValue] = useState<string>(initialDate ? format(initialDate, formatString, { locale: faIR }) : '');
  const [currentMonth, setCurrentMonth] = useState<Date>(initialDate || new Date());
  const [isOpen, setIsOpen] = useState<boolean>(false);
  
  // Update input value when value prop changes
  useEffect(() => {
    if (value) {
      const dateValue = typeof value === 'string' ? parse(value, formatString, new Date()) : value;
      if (isValid(dateValue)) {
        setSelectedDate(dateValue);
        setInputValue(format(dateValue, formatString, { locale: faIR }));
        setCurrentMonth(dateValue);
      }
    } else {
      setSelectedDate(null);
      setInputValue('');
    }
  }, [value, formatString]);
  
  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as HTMLElement;
      if (isOpen && !target.closest('.date-picker-container')) {
        setIsOpen(false);
      }
    };
    
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isOpen]);
  
  // Handle input change
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setInputValue(value);
    
    if (value === '') {
      setSelectedDate(null);
      onChange(null);
      return;
    }
    
    try {
      const parsedDate = parse(value, formatString, new Date());
      if (isValid(parsedDate)) {
        setSelectedDate(parsedDate);
        setCurrentMonth(parsedDate);
        onChange(parsedDate);
      }
    } catch (error) {
      console.error('Error parsing date:', error);
    }
  };
  
  // Handle date selection
  const handleDateSelect = (date: Date) => {
    setSelectedDate(date);
    setInputValue(format(date, formatString, { locale: faIR }));
    setIsOpen(false);
    onChange(date);
  };
  
  // Check if a date is disabled
  const isDateDisabled = (date: Date): boolean => {
    if (minDate && date < minDate) return true;
    if (maxDate && date > maxDate) return true;
    return false;
  };
  
  // Navigate to previous month
  const prevMonth = () => {
    setCurrentMonth(subMonths(currentMonth, 1));
  };
  
  // Navigate to next month
  const nextMonth = () => {
    setCurrentMonth(addMonths(currentMonth, 1));
  };
  
  // Clear selected date
  const clearDate = () => {
    setSelectedDate(null);
    setInputValue('');
    onChange(null);
  };
  
  // Generate days for current month view
  const daysInMonth = () => {
    const firstDayOfMonth = startOfMonth(currentMonth);
    const lastDayOfMonth = endOfMonth(currentMonth);
    
    return eachDayOfInterval({ start: firstDayOfMonth, end: lastDayOfMonth });
  };
  
  // Get day of week names (localized)
  const getDayNames = () => {
    const days = ['یکشنبه', 'دوشنبه', 'سه‌شنبه', 'چهارشنبه', 'پنج‌شنبه', 'جمعه', 'شنبه'];
    return isRtl ? [...days].reverse() : days;
  };
  
  // Render calendar
  const renderCalendar = () => {
    const days = daysInMonth();
    const dayNames = getDayNames();
    
    return (
      <div className={`absolute z-50 mt-1 bg-white rounded-lg shadow-lg border border-gray-200 p-3 ${isRtl ? 'right-0' : 'left-0'}`}>
        {/* Calendar header */}
        <div className="flex justify-between items-center mb-4">
          <button 
            type="button"
            onClick={prevMonth}
            className="p-1 rounded-full hover:bg-gray-100"
          >
            {isRtl ? <ChevronLeft size={18} /> : <ChevronRight size={18} />}
          </button>
          
          <div className="font-medium">
            {format(currentMonth, 'MMMM yyyy', { locale: faIR })}
          </div>
          
          <button 
            type="button"
            onClick={nextMonth}
            className="p-1 rounded-full hover:bg-gray-100"
          >
            {isRtl ? <ChevronRight size={18} /> : <ChevronLeft size={18} />}
          </button>
        </div>
        
        {/* Day names */}
        <div className="grid grid-cols-7 gap-1 mb-2">
          {dayNames.map((day, i) => (
            <div key={i} className="text-center text-xs font-medium text-gray-500 py-1">
              {day.substring(0, 1)}
            </div>
          ))}
        </div>
        
        {/* Days */}
        <div className="grid grid-cols-7 gap-1">
          {days.map((day, i) => {
            const isSelected = selectedDate ? isSameDay(day, selectedDate) : false;
            const isDisabled = isDateDisabled(day);
            const isToday = isSameDay(day, new Date());
            
            return (
              <button
                key={i}
                type="button"
                disabled={isDisabled}
                onClick={() => handleDateSelect(day)}
                className={`
                  text-center py-1 rounded-md text-sm
                  ${isSelected ? 'bg-primary text-white' : ''}
                  ${isToday && !isSelected ? 'border border-primary text-primary' : ''}
                  ${!isSelected && !isToday ? 'hover:bg-gray-100' : ''}
                  ${isDisabled ? 'opacity-30 cursor-not-allowed' : 'cursor-pointer'}
                `}
              >
                {format(day, 'd', { locale: faIR })}
              </button>
            );
          })}
        </div>
      </div>
    );
  };
  
  return (
    <div className={`date-picker-container relative ${className}`}>
      <div className="relative">
        <input
          type="text"
          value={inputValue}
          onChange={handleInputChange}
          onClick={() => !disabled && setIsOpen(true)}
          placeholder={placeholder}
          className={`
            w-full px-3 py-2 border border-gray-300 rounded-md
            ${isRtl ? 'text-right' : 'text-left'}
            focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent
            ${disabled ? 'bg-gray-100 cursor-not-allowed' : ''}
          `}
          disabled={disabled}
        />
        
        <div className="absolute inset-y-0 right-0 flex items-center pr-3 pointer-events-none">
          <Calendar size={18} className="text-gray-400" />
        </div>
        
        {showClearButton && inputValue && !disabled && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              clearDate();
            }}
            className="absolute inset-y-0 left-0 flex items-center pl-3"
          >
            <X size={16} className="text-gray-400 hover:text-gray-600" />
          </button>
        )}
      </div>
      
      {isOpen && renderCalendar()}
    </div>
  );
} 