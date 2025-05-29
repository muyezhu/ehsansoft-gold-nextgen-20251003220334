'use client';

import { useEffect, useState, useRef } from 'react';
import { debounce } from 'lodash';
import { Search, MapPin, X } from 'lucide-react';

interface Coordinates {
  lat: number;
  lng: number;
}

interface Address {
  displayName: string;
  city: string;
  province: string;
  postalCode?: string;
  coordinates: Coordinates;
}

interface MapAddressPickerProps {
  defaultAddress?: Address;
  onAddressSelect: (address: Address) => void;
  placeholder?: string;
  required?: boolean;
  disabled?: boolean;
  error?: string;
  showMap?: boolean;
  className?: string;
}

export default function MapAddressPicker({
  defaultAddress,
  onAddressSelect,
  placeholder = 'جستجوی آدرس...',
  required = false,
  disabled = false,
  error,
  showMap = true,
  className = '',
}: MapAddressPickerProps) {
  const [query, setQuery] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const [searchResults, setSearchResults] = useState<Address[]>([]);
  const [selectedAddress, setSelectedAddress] = useState<Address | null>(defaultAddress || null);
  const [showResults, setShowResults] = useState(false);
  const searchRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<HTMLDivElement>(null);

  // Mock geocoding function - would be replaced with actual API call
  const geocodeAddress = async (searchQuery: string): Promise<Address[]> => {
    // Simulating API latency
    await new Promise(resolve => setTimeout(resolve, 500));
    
    if (!searchQuery.trim()) return [];
    
    // Mock data
    return [
      {
        displayName: 'خیابان ولیعصر، تهران، استان تهران',
        city: 'تهران',
        province: 'استان تهران',
        postalCode: '1234567890',
        coordinates: { lat: 35.7219, lng: 51.3347 }
      },
      {
        displayName: 'خیابان شریعتی، تهران، استان تهران',
        city: 'تهران',
        province: 'استان تهران',
        postalCode: '1987654321',
        coordinates: { lat: 35.7248, lng: 51.4259 }
      },
      {
        displayName: searchQuery + '، اصفهان، استان اصفهان',
        city: 'اصفهان',
        province: 'استان اصفهان',
        coordinates: { lat: 32.6539, lng: 51.6660 }
      }
    ];
  };

  const debouncedSearch = debounce(async (searchQuery: string) => {
    if (searchQuery.length < 3) {
      setSearchResults([]);
      return;
    }
    
    setIsSearching(true);
    try {
      const results = await geocodeAddress(searchQuery);
      setSearchResults(results);
    } catch (error) {
      console.error('Error searching addresses:', error);
    } finally {
      setIsSearching(false);
    }
  }, 500);

  useEffect(() => {
    debouncedSearch(query);
    // Make sure to remove the listener when the component unmounts
    return () => {
      // Cast to the correct type with cancel method
      (debouncedSearch as any).cancel?.();
    };
  }, [query]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(event.target as Node)) {
        setShowResults(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    if (showMap && mapRef.current && selectedAddress) {
      // Initialize map (if using a map library)
      // This is a placeholder for map initialization code
      console.log('Initializing map with coordinates:', selectedAddress.coordinates);
      
      // Mock map rendering
      const mapElement = mapRef.current;
      mapElement.innerHTML = '';
      
      const mapImage = document.createElement('div');
      mapImage.className = 'relative w-full h-full bg-gray-200 flex items-center justify-center';
      mapImage.innerHTML = `
        <div class="absolute">
          <MapPin className="h-8 w-8 text-primary" />
        </div>
        <div class="text-sm text-gray-500">
          Map centered at: ${selectedAddress.coordinates.lat.toFixed(4)}, ${selectedAddress.coordinates.lng.toFixed(4)}
        </div>
      `;
      
      mapElement.appendChild(mapImage);
    }
  }, [selectedAddress, showMap]);

  const handleSelectAddress = (address: Address) => {
    setSelectedAddress(address);
    setQuery('');
    setShowResults(false);
    onAddressSelect(address);
  };

  const handleClearAddress = () => {
    setSelectedAddress(null);
    setQuery('');
    onAddressSelect({
      displayName: '',
      city: '',
      province: '',
      coordinates: { lat: 0, lng: 0 }
    });
  };
  
  return (
    <div className={`w-full ${className}`}>
      <div 
        ref={searchRef} 
        className="relative w-full"
      >
        {selectedAddress ? (
          <div className="relative w-full rounded-md border border-input bg-background px-3 py-2 text-sm">
            <div className="flex items-center">
              <MapPin className="h-4 w-4 mr-2 text-muted-foreground" />
              <span className="flex-1">{selectedAddress.displayName}</span>
              <button 
                type="button"
                onClick={handleClearAddress}
                className="p-1 hover:bg-muted rounded-full"
                aria-label="Clear address"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
        ) : (
          <div className="relative w-full">
            <div className="absolute inset-y-0 left-0 flex items-center pl-3 pointer-events-none">
              <Search className="h-4 w-4 text-muted-foreground" />
            </div>
            <input
              type="text"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                if (e.target.value.length > 2) {
                  setShowResults(true);
                } else {
                  setShowResults(false);
                }
              }}
              onFocus={() => query.length > 2 && setShowResults(true)}
              placeholder={placeholder}
              required={required}
              disabled={disabled}
              className={`block w-full pl-10 rounded-md border border-input bg-background px-3 py-2 text-sm ${
                error ? 'border-destructive' : ''
              }`}
            />
          </div>
        )}

        {/* Search results dropdown */}
        {showResults && (
          <div className="absolute z-10 mt-1 w-full bg-background shadow-lg rounded-md border border-input max-h-60 overflow-auto">
            {isSearching ? (
              <div className="p-2 text-center text-sm text-muted-foreground">
                در حال جستجو...
              </div>
            ) : searchResults.length > 0 ? (
              <ul>
                {searchResults.map((address, index) => (
                  <li 
                    key={index}
                    onClick={() => handleSelectAddress(address)}
                    className="px-3 py-2 hover:bg-muted cursor-pointer text-sm"
                  >
                    <div className="flex items-center">
                      <MapPin className="h-4 w-4 mr-2 text-muted-foreground" />
                      <span>{address.displayName}</span>
                    </div>
                  </li>
                ))}
              </ul>
            ) : query.length > 2 ? (
              <div className="p-2 text-center text-sm text-muted-foreground">
                نتیجه‌ای یافت نشد
              </div>
            ) : null}
          </div>
        )}
      </div>

      {error && (
        <p className="mt-1 text-sm text-destructive">{error}</p>
      )}

      {/* Map container */}
      {showMap && (
        <div 
          ref={mapRef}
          className="mt-3 h-[200px] w-full rounded-md border border-input bg-background"
        >
          {!selectedAddress && (
            <div className="h-full w-full flex items-center justify-center text-sm text-muted-foreground">
              یک آدرس انتخاب کنید تا نقشه نمایش داده شود
            </div>
          )}
        </div>
      )}
    </div>
  );
} 