"use client";

import React, { useState, useEffect, useRef } from 'react';
import { Search, MapPin, X } from 'lucide-react';

interface AddressResult {
  id: string;
  mainText: string;
  secondaryText: string;
  fullAddress: string;
}

interface AddressPickerProps {
  value?: string;
  onChange: (address: string) => void;
  onSelect?: (address: AddressResult) => void;
  placeholder?: string;
  className?: string;
  disabled?: boolean;
}

// Mock data - would be replaced with actual API call
const mockAddressResults: AddressResult[] = [
  {
    id: '1',
    mainText: 'Tehran, District 1',
    secondaryText: 'Vali Asr St.',
    fullAddress: 'Tehran, District 1, Vali Asr St., Iran'
  },
  {
    id: '2',
    mainText: 'Tehran, District 2',
    secondaryText: 'Saadat Abad',
    fullAddress: 'Tehran, District 2, Saadat Abad, Iran'
  },
  {
    id: '3',
    mainText: 'Tehran, District 3',
    secondaryText: 'Farmanieh',
    fullAddress: 'Tehran, District 3, Farmanieh, Iran'
  },
  {
    id: '4',
    mainText: 'Tehran, District 6',
    secondaryText: 'Keshavarz Blvd',
    fullAddress: 'Tehran, District 6, Keshavarz Blvd, Iran'
  }
];

export function AddressPicker({
  value = '',
  onChange,
  onSelect,
  placeholder = 'Search for an address...',
  className = '',
  disabled = false
}: AddressPickerProps) {
  const [inputValue, setInputValue] = useState(value);
  const [results, setResults] = useState<AddressResult[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const wrapperRef = useRef<HTMLDivElement>(null);

  // Handle outside clicks
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  // Simulate API call with mock data
  const searchAddresses = (query: string) => {
    setIsLoading(true);
    
    // Simulate API delay
    setTimeout(() => {
      if (query.trim() === '') {
        setResults([]);
      } else {
        const filteredResults = mockAddressResults.filter(
          address => address.fullAddress.toLowerCase().includes(query.toLowerCase())
        );
        setResults(filteredResults);
      }
      setIsLoading(false);
    }, 500);
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newValue = e.target.value;
    setInputValue(newValue);
    onChange(newValue);
    
    if (newValue.trim() !== '') {
      searchAddresses(newValue);
      setIsOpen(true);
    } else {
      setResults([]);
      setIsOpen(false);
    }
  };

  const handleSelectAddress = (address: AddressResult) => {
    setInputValue(address.fullAddress);
    onChange(address.fullAddress);
    if (onSelect) onSelect(address);
    setIsOpen(false);
  };

  const clearInput = () => {
    setInputValue('');
    onChange('');
    setResults([]);
    setIsOpen(false);
  };

  return (
    <div 
      ref={wrapperRef} 
      className={`relative w-full ${className}`}
    >
      <div className="relative">
        <div className="absolute inset-y-0 left-0 flex items-center pl-3 pointer-events-none text-gray-500">
          <MapPin size={18} />
        </div>
        
        <input
          type="text"
          value={inputValue}
          onChange={handleInputChange}
          disabled={disabled}
          placeholder={placeholder}
          className="w-full py-2.5 pl-10 pr-10 bg-white border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
        />
        
        {inputValue && (
          <button
            type="button"
            onClick={clearInput}
            className="absolute inset-y-0 right-0 flex items-center pr-3 text-gray-400 hover:text-gray-600"
          >
            <X size={18} />
          </button>
        )}
      </div>

      {isOpen && (
        <div className="absolute z-10 w-full mt-1 bg-white border border-gray-300 rounded-md shadow-lg max-h-60 overflow-y-auto">
          {isLoading ? (
            <div className="p-4 text-center text-gray-500">
              Searching...
            </div>
          ) : results.length > 0 ? (
            <ul>
              {results.map((address) => (
                <li
                  key={address.id}
                  onClick={() => handleSelectAddress(address)}
                  className="px-4 py-2 hover:bg-gray-100 cursor-pointer"
                >
                  <div className="font-medium">{address.mainText}</div>
                  <div className="text-sm text-gray-500">{address.secondaryText}</div>
                </li>
              ))}
            </ul>
          ) : (
            <div className="p-4 text-center text-gray-500">
              No results found
            </div>
          )}
        </div>
      )}
    </div>
  );
} 