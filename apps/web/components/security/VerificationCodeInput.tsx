import React, { useState, useRef, useEffect } from 'react';
import { Input } from '../ui/Input';

type VerificationCodeInputProps = {
  length?: number;
  onComplete: (code: string) => void;
  disabled?: boolean;
};

export function VerificationCodeInput({
  length = 6,
  onComplete,
  disabled = false,
}: VerificationCodeInputProps) {
  const [code, setCode] = useState<string[]>(Array(length).fill(''));
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);
  
  // Initialize the refs array
  useEffect(() => {
    inputRefs.current = inputRefs.current.slice(0, length);
  }, [length]);
  
  // Focus first input on mount
  useEffect(() => {
    if (!disabled && inputRefs.current[0]) {
      inputRefs.current[0].focus();
    }
  }, [disabled]);
  
  // Handle input change
  const handleChange = (e: React.ChangeEvent<HTMLInputElement>, index: number) => {
    const value = e.target.value;
    
    // Only accept numbers
    if (!/^[0-9]*$/.test(value)) return;
    
    // Update the code array
    const newCode = [...code];
    
    // Take only the last character if multiple were pasted
    newCode[index] = value.substring(value.length - 1);
    setCode(newCode);
    
    // Auto-focus next input
    if (value && index < length - 1 && inputRefs.current[index + 1]) {
      inputRefs.current[index + 1].focus();
    }
    
    // Call onComplete callback if all digits are filled
    if (newCode.every(digit => digit !== '')) {
      onComplete(newCode.join(''));
    }
  };
  
  // Handle key down events
  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>, index: number) => {
    // Move focus to previous input on backspace if current input is empty
    if (e.key === 'Backspace' && !code[index] && index > 0 && inputRefs.current[index - 1]) {
      inputRefs.current[index - 1].focus();
    }
    
    // Move focus on arrow keys
    if (e.key === 'ArrowLeft' && index > 0 && inputRefs.current[index - 1]) {
      e.preventDefault();
      inputRefs.current[index - 1].focus();
    }
    
    if (e.key === 'ArrowRight' && index < length - 1 && inputRefs.current[index + 1]) {
      e.preventDefault();
      inputRefs.current[index + 1].focus();
    }
  };
  
  // Handle paste event
  const handlePaste = (e: React.ClipboardEvent<HTMLInputElement>, index: number) => {
    e.preventDefault();
    const pastedData = e.clipboardData.getData('text/plain').trim();
    
    // Only accept numbers
    if (!/^[0-9]*$/.test(pastedData)) return;
    
    // Fill the code array with pasted digits
    const newCode = [...code];
    for (let i = 0; i < Math.min(pastedData.length, length - index); i++) {
      newCode[index + i] = pastedData[i];
    }
    
    setCode(newCode);
    
    // Focus the appropriate input
    const focusIndex = Math.min(index + pastedData.length, length - 1);
    if (inputRefs.current[focusIndex]) {
      inputRefs.current[focusIndex].focus();
    }
    
    // Call onComplete callback if all digits are filled
    if (newCode.every(digit => digit !== '')) {
      onComplete(newCode.join(''));
    }
  };
  
  return (
    <div className="flex gap-2 justify-center">
      {Array.from({ length }, (_, index) => (
        <Input
          key={index}
          ref={el => (inputRefs.current[index] = el)}
          type="text"
          value={code[index]}
          onChange={e => handleChange(e, index)}
          onKeyDown={e => handleKeyDown(e, index)}
          onPaste={e => handlePaste(e, index)}
          maxLength={1}
          className="w-12 h-12 text-center text-lg font-mono"
          inputMode="numeric"
          autoComplete="one-time-code"
          disabled={disabled}
          aria-label={`Digit ${index + 1}`}
        />
      ))}
    </div>
  );
} 