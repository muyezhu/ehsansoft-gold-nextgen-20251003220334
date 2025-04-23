import * as React from 'react';
import { cn } from './utils';

interface SliderProps extends React.HTMLAttributes<HTMLDivElement> {
  defaultValue?: number[];
  value?: number[];
  onValueChange?: (value: number[]) => void;
  min?: number;
  max?: number;
  step?: number;
  disabled?: boolean;
}

export function Slider({
  defaultValue,
  value,
  onValueChange,
  min = 0,
  max = 100,
  step = 1,
  disabled = false,
  className,
  ...props
}: SliderProps) {
  const sliderRef = React.useRef<HTMLDivElement>(null);
  const thumbRef = React.useRef<HTMLDivElement>(null);
  const [isDragging, setIsDragging] = React.useState(false);
  const [localValue, setLocalValue] = React.useState<number[]>(
    value !== undefined ? value : defaultValue || [0]
  );
  
  React.useEffect(() => {
    if (value !== undefined) {
      setLocalValue(value);
    }
  }, [value]);
  
  // Clamp value to min/max range and ensure it's a multiple of step
  const clampValue = React.useCallback(
    (val: number) => {
      const clampedValue = Math.max(min, Math.min(max, val));
      const steps = Math.round((clampedValue - min) / step);
      return steps * step + min;
    },
    [min, max, step]
  );
  
  // Convert pixel position to slider value
  const positionToValue = React.useCallback(
    (position: number) => {
      if (!sliderRef.current) return min;
      
      const sliderRect = sliderRef.current.getBoundingClientRect();
      const sliderWidth = sliderRect.width;
      const pixelRatio = (position - sliderRect.left) / sliderWidth;
      const rawValue = min + pixelRatio * (max - min);
      
      return clampValue(rawValue);
    },
    [min, max, clampValue]
  );
  
  // Convert value to percentage for styling
  const valueToPercent = React.useCallback(
    (val: number) => {
      return ((val - min) / (max - min)) * 100;
    },
    [min, max]
  );
  
  const updateValue = React.useCallback(
    (clientX: number) => {
      const newValue = [positionToValue(clientX)];
      setLocalValue(newValue);
      onValueChange?.(newValue);
    },
    [positionToValue, onValueChange]
  );
  
  const handlePointerDown = (e: React.PointerEvent) => {
    if (disabled) return;
    
    // Prevent default behavior to avoid text selection etc.
    e.preventDefault();
    
    // Set focus to the slider for keyboard navigation
    sliderRef.current?.focus();
    
    // Start dragging process
    setIsDragging(true);
    
    // Update value based on pointer position
    updateValue(e.clientX);
    
    // Capture pointer to get events even when cursor leaves the element
    thumbRef.current?.setPointerCapture(e.pointerId);
  };
  
  const handlePointerMove = (e: React.PointerEvent) => {
    if (disabled || !isDragging) return;
    
    updateValue(e.clientX);
  };
  
  const handlePointerUp = (e: React.PointerEvent) => {
    if (disabled) return;
    
    setIsDragging(false);
    thumbRef.current?.releasePointerCapture(e.pointerId);
  };
  
  // Handle keyboard navigation
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (disabled) return;
    
    const currentValue = localValue[0];
    let newValue = currentValue;
    
    switch (e.key) {
      case 'ArrowRight':
      case 'ArrowUp':
        newValue = clampValue(currentValue + step);
        break;
      case 'ArrowLeft':
      case 'ArrowDown':
        newValue = clampValue(currentValue - step);
        break;
      case 'Home':
        newValue = min;
        break;
      case 'End':
        newValue = max;
        break;
      default:
        return;
    }
    
    e.preventDefault();
    const updatedValues = [newValue];
    setLocalValue(updatedValues);
    onValueChange?.(updatedValues);
  };
  
  return (
    <div
      ref={sliderRef}
      className={cn(
        'relative flex w-full touch-none select-none items-center',
        disabled && 'opacity-50 cursor-not-allowed',
        className
      )}
      onPointerDown={handlePointerDown}
      tabIndex={disabled ? -1 : 0}
      role="slider"
      aria-valuemin={min}
      aria-valuemax={max}
      aria-valuenow={localValue[0]}
      aria-disabled={disabled}
      onKeyDown={handleKeyDown}
      {...props}
    >
      {/* Track background */}
      <div className="relative h-2 w-full rounded-full bg-slate-200 dark:bg-slate-700">
        {/* Active track */}
        <div
          className="absolute h-full rounded-full bg-primary"
          style={{ width: `${valueToPercent(localValue[0])}%` }}
        />
        
        {/* Thumb */}
        <div
          ref={thumbRef}
          className={cn(
            'block h-4 w-4 rounded-full bg-primary shadow-md ring-offset-background transition-colors',
            'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2',
            isDragging && 'scale-110'
          )}
          style={{
            position: 'absolute',
            left: `calc(${valueToPercent(localValue[0])}% - 8px)`,
            top: '-4px'
          }}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
        />
      </div>
    </div>
  );
} 