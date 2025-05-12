'use client';

import { useRef, useState, useEffect, KeyboardEvent, ClipboardEvent } from 'react';
import { Input } from '@/components/ui/input';

export interface VerificationCodeInputProps {
  length?: number;
  onChange: (code: string) => void;
  autoFocus?: boolean;
  className?: string;
  disabled?: boolean;
}

export function VerificationCodeInput({
  length = 6,
  onChange,
  autoFocus = true,
  className = '',
  disabled = false
}: VerificationCodeInputProps) {
  const [code, setCode] = useState<string[]>(Array(length).fill(''));
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);

  useEffect(() => {
    // Initialize refs array
    inputRefs.current = inputRefs.current.slice(0, length);
    
    // Auto-focus the first input when component mounts
    if (autoFocus && inputRefs.current[0]) {
      inputRefs.current[0].focus();
    }
  }, [length, autoFocus]);

  useEffect(() => {
    // Notify parent component when code changes
    onChange(code.join(''));
  }, [code, onChange]);

  const handleChange = (value: string, index: number) => {
    // Only allow digits
    if (!/^\d*$/.test(value)) return;

    const newCode = [...code];
    // Keep only the first character if multiple were somehow entered
    newCode[index] = value.substring(0, 1);
    setCode(newCode);

    // Auto advance to next input when a digit is entered
    if (value && index < length - 1 && inputRefs.current[index + 1]) {
      inputRefs.current[index + 1].focus();
    }
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>, index: number) => {
    // Handle backspace - move to previous input if current is empty
    if (e.key === 'Backspace' && !code[index] && index > 0 && inputRefs.current[index - 1]) {
      inputRefs.current[index - 1].focus();
    }
    
    // Handle arrow keys for navigation
    if (e.key === 'ArrowLeft' && index > 0 && inputRefs.current[index - 1]) {
      e.preventDefault();
      inputRefs.current[index - 1].focus();
    }
    
    if (e.key === 'ArrowRight' && index < length - 1 && inputRefs.current[index + 1]) {
      e.preventDefault();
      inputRefs.current[index + 1].focus();
    }
  };

  const handlePaste = (e: ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault();
    const pastedData = e.clipboardData.getData('text/plain').trim();
    
    // Only process if the pasted content looks like a verification code
    if (!/^\d+$/.test(pastedData)) return;
    
    const pastedCode = pastedData.substring(0, length).split('');
    const newCode = [...code];
    
    // Fill the code array with pasted digits
    for (let i = 0; i < pastedCode.length; i++) {
      newCode[i] = pastedCode[i];
    }
    
    setCode(newCode);
    
    // Focus the next empty input or the last one
    const lastFilledIndex = Math.min(pastedCode.length, length - 1);
    if (inputRefs.current[lastFilledIndex]) {
      inputRefs.current[lastFilledIndex].focus();
    }
  };

  return (
    <div className={`flex items-center justify-between gap-2 ${className}`}>
      {Array.from({ length }).map((_, index) => (
        <Input
          key={index}
          ref={el => inputRefs.current[index] = el}
          type="text"
          inputMode="numeric"
          pattern="\d*"
          maxLength={1}
          value={code[index] || ''}
          onChange={e => handleChange(e.target.value, index)}
          onKeyDown={e => handleKeyDown(e, index)}
          onPaste={handlePaste}
          className="w-12 h-12 text-center text-xl font-medium"
          disabled={disabled}
          aria-label={`Digit ${index + 1} of verification code`}
        />
      ))}
    </div>
  );
} 