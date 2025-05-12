"use client";

import React, { useState, useEffect, useRef } from 'react';

interface Coordinates {
  lat: number;
  lng: number;
}

interface MapboxPickerProps {
  defaultLocation?: Coordinates;
  onLocationChange?: (location: Coordinates) => void;
  apiKey?: string;
  height?: number | string;
  width?: number | string;
  zoom?: number;
  showSearch?: boolean;
  placeholder?: string;
  label?: string;
  className?: string;
  readOnly?: boolean;
}

export function MapboxPicker({
  defaultLocation = { lat: 35.7219, lng: 51.3347 }, // Tehran by default
  onLocationChange,
  apiKey,
  height = 400,
  width = '100%',
  zoom = 13,
  showSearch = true,
  placeholder = 'جستجوی آدرس...',
  label,
  className = '',
  readOnly = false
}: MapboxPickerProps) {
  const [location, setLocation] = useState<Coordinates>(defaultLocation);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [mapLoaded, setMapLoaded] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<any>(null);
  const markerRef = useRef<any>(null);
  const searchTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  
  // Initialize the map
  useEffect(() => {
    if (!mapContainerRef.current || mapLoaded || !apiKey) return;
    
    // Mock implementation without actual Mapbox
    if (!apiKey) {
      setMapLoaded(true);
      console.warn('No Mapbox API key provided, using static map fallback');
      return;
    }
    
    // This would be the actual implementation with Mapbox
    try {
      // Load Mapbox script dynamically
      const script = document.createElement('script');
      script.src = `https://api.mapbox.com/mapbox-gl-js/v2.14.1/mapbox-gl.js`;
      script.async = true;
      
      script.onload = () => {
        if (window.mapboxgl) {
          window.mapboxgl.accessToken = apiKey;
          
          const map = new window.mapboxgl.Map({
            container: mapContainerRef.current!,
            style: 'mapbox://styles/mapbox/streets-v11',
            center: [location.lng, location.lat],
            zoom: zoom
          });
          
          map.on('load', () => {
            setMapLoaded(true);
            mapRef.current = map;
            
            // Add marker
            const marker = new window.mapboxgl.Marker({
              draggable: !readOnly
            })
              .setLngLat([location.lng, location.lat])
              .addTo(map);
            
            markerRef.current = marker;
            
            if (!readOnly) {
              // Update location when marker is dragged
              marker.on('dragend', () => {
                const lngLat = marker.getLngLat();
                const newLocation = { lat: lngLat.lat, lng: lngLat.lng };
                setLocation(newLocation);
                onLocationChange?.(newLocation);
              });
              
              // Update marker position when clicking on the map
              map.on('click', (e: any) => {
                const { lng, lat } = e.lngLat;
                marker.setLngLat([lng, lat]);
                const newLocation = { lat, lng };
                setLocation(newLocation);
                onLocationChange?.(newLocation);
              });
            }
          });
        }
      };
      
      script.onerror = () => {
        setError('Failed to load Mapbox script');
        setMapLoaded(true); // Mark as loaded to show fallback
      };
      
      document.head.appendChild(script);
      
      return () => {
        if (mapRef.current) {
          mapRef.current.remove();
        }
      };
    } catch (err) {
      console.error('Error initializing map:', err);
      setError('Failed to initialize map');
      setMapLoaded(true); // Mark as loaded to show fallback
    }
  }, [apiKey, location.lat, location.lng, zoom, onLocationChange, readOnly]);
  
  // Update marker position when defaultLocation changes
  useEffect(() => {
    if (mapLoaded && markerRef.current && mapRef.current) {
      markerRef.current.setLngLat([defaultLocation.lng, defaultLocation.lat]);
      mapRef.current.flyTo({
        center: [defaultLocation.lng, defaultLocation.lat],
        zoom: zoom
      });
    }
    
    setLocation(defaultLocation);
  }, [defaultLocation, mapLoaded, zoom]);
  
  // Search for location
  const handleSearch = async () => {
    if (!searchQuery.trim() || !apiKey) return;
    
    setIsLoading(true);
    
    try {
      const response = await fetch(
        `https://api.mapbox.com/geocoding/v5/mapbox.places/${encodeURIComponent(
          searchQuery
        )}.json?access_token=${apiKey}&limit=5`
      );
      
      if (!response.ok) {
        throw new Error('Geocoding request failed');
      }
      
      const data = await response.json();
      setSearchResults(data.features || []);
    } catch (err) {
      console.error('Error searching for location:', err);
      setError('Failed to search for location');
    } finally {
      setIsLoading(false);
    }
  };
  
  // Debounced search
  useEffect(() => {
    if (searchTimeoutRef.current) {
      clearTimeout(searchTimeoutRef.current);
    }
    
    if (searchQuery.trim()) {
      searchTimeoutRef.current = setTimeout(handleSearch, 500);
    } else {
      setSearchResults([]);
    }
    
    return () => {
      if (searchTimeoutRef.current) {
        clearTimeout(searchTimeoutRef.current);
      }
    };
  }, [searchQuery, apiKey]);
  
  // Handle selecting a search result
  const handleSelectLocation = (feature: any) => {
    const [lng, lat] = feature.center;
    const newLocation = { lat, lng };
    
    setLocation(newLocation);
    onLocationChange?.(newLocation);
    
    if (mapRef.current && markerRef.current) {
      markerRef.current.setLngLat([lng, lat]);
      mapRef.current.flyTo({
        center: [lng, lat],
        zoom: zoom
      });
    }
    
    setSearchResults([]);
    setSearchQuery(feature.place_name);
  };
  
  // Render a static fallback if no API key or error loading the map
  const renderStaticMap = () => {
    return (
      <div 
        style={{ 
          height, 
          width, 
          backgroundImage: `url(https://api.mapbox.com/styles/v1/mapbox/streets-v11/static/${location.lng},${location.lat},${zoom},0/600x400?access_token=${apiKey || 'placeholder'})`,
          backgroundSize: 'cover',
          backgroundPosition: 'center',
          position: 'relative',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center'
        }}
        className="rounded-md overflow-hidden"
      >
        {!apiKey && (
          <div className="absolute inset-0 bg-gray-200 flex items-center justify-center">
            <div className="text-center p-4">
              <p className="text-gray-500 mb-2">نقشه در حال حاضر قابل دسترسی نیست</p>
              <p className="text-gray-400 text-sm">
                لطفا یک API Key Mapbox تنظیم کنید
              </p>
              <div className="mt-4 flex justify-center">
                <div className="h-10 w-10 bg-gray-400 rounded-full relative">
                  <div className="absolute bottom-0 right-0 h-3 w-3 bg-gray-300 rounded-full transform translate-x-1/2 translate-y-1/2"></div>
                </div>
              </div>
              <p className="mt-2 text-gray-500">
                {location.lat.toFixed(6)}, {location.lng.toFixed(6)}
              </p>
            </div>
          </div>
        )}
        
        {error && (
          <div className="absolute inset-0 bg-red-50 flex items-center justify-center">
            <div className="text-center p-4">
              <p className="text-red-500 mb-2">خطا در بارگیری نقشه</p>
              <p className="text-red-400 text-sm">{error}</p>
            </div>
          </div>
        )}
        
        {!error && apiKey && (
          <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
            <div className="h-8 w-8 rounded-full bg-red-500 border-2 border-white shadow-md"></div>
          </div>
        )}
      </div>
    );
  };
  
  return (
    <div className={`${className}`}>
      {label && (
        <label className="block text-sm font-medium text-gray-700 mb-1">
          {label}
        </label>
      )}
      
      {showSearch && (
        <div className="mb-2 relative">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={placeholder}
            className="w-full py-2 px-3 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            disabled={readOnly}
          />
          
          {isLoading && (
            <div className="absolute inset-y-0 right-0 pr-3 flex items-center">
              <div className="animate-spin h-4 w-4 border-2 border-gray-500 border-t-transparent rounded-full"></div>
            </div>
          )}
          
          {searchResults.length > 0 && (
            <div className="absolute z-10 mt-1 w-full bg-white border border-gray-300 rounded-md shadow-lg max-h-60 overflow-auto">
              {searchResults.map((feature) => (
                <button
                  key={feature.id}
                  className="block w-full text-right px-4 py-2 text-sm hover:bg-gray-100 border-b border-gray-200 last:border-b-0"
                  onClick={() => handleSelectLocation(feature)}
                >
                  {feature.place_name}
                </button>
              ))}
            </div>
          )}
        </div>
      )}
      
      <div 
        ref={mapContainerRef}
        style={{ height, width }}
        className="rounded-md overflow-hidden border border-gray-300"
      >
        {(!mapLoaded || !apiKey || error) && renderStaticMap()}
      </div>
      
      <div className="mt-2 flex justify-between text-sm text-gray-500">
        <div>طول جغرافیایی: {location.lng.toFixed(6)}</div>
        <div>عرض جغرافیایی: {location.lat.toFixed(6)}</div>
      </div>
    </div>
  );
}

// Add this TypeScript definition to make TypeScript happy
declare global {
  interface Window {
    mapboxgl?: any;
  }
} 