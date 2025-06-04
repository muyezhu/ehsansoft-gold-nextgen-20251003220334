import { useState, useEffect } from 'react';
// @ts-ignore - Adding ts-ignore until recharts types are installed
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer
} from '@/lib/dynamic-recharts';

// Define the data type for gold price data points
interface GoldPricePoint {
  date: string;
  price: number;
}

interface GoldPriceChartProps {
  data?: GoldPricePoint[];
  loading?: boolean;
  error?: string | null;
  height?: number | string;
  timeFrame?: '1D' | '1W' | '1M' | '3M' | '1Y' | 'ALL';
  onTimeFrameChange?: (timeFrame: '1D' | '1W' | '1M' | '3M' | '1Y' | 'ALL') => void;
}

// This is kept only for fallback if API fails completely
const mockGoldData: GoldPricePoint[] = [
  { date: '2023-01-01', price: 2850000 },
  { date: '2023-02-01', price: 2950000 },
  { date: '2023-03-01', price: 3050000 },
  { date: '2023-04-01', price: 3250000 },
  { date: '2023-05-01', price: 3150000 },
  { date: '2023-06-01', price: 3350000 },
  { date: '2023-07-01', price: 3450000 },
  { date: '2023-08-01', price: 3550000 },
  { date: '2023-09-01', price: 3650000 },
  { date: '2023-10-01', price: 3750000 },
];

const timeFrameOptions = ['1D', '1W', '1M', '3M', '1Y', 'ALL'] as const;

// Map UI timeframes to API period parameters
const timeFrameToApiPeriod = {
  '1D': 'day',
  '1W': 'week',
  '1M': 'month',
  '3M': 'quarter',
  '1Y': 'year',
  'ALL': 'all'
};

export default function GoldPriceChart({
  data,
  loading: externalLoading = false,
  error: externalError = null,
  height = 300,
  timeFrame = '1M',
  onTimeFrameChange,
}: GoldPriceChartProps) {
  const [chartData, setChartData] = useState<GoldPricePoint[]>([]);
  const [activeTimeFrame, setActiveTimeFrame] = useState<'1D' | '1W' | '1M' | '3M' | '1Y' | 'ALL'>(timeFrame);
  const [internalLoading, setInternalLoading] = useState(false);
  const [internalError, setInternalError] = useState<string | null>(null);
  const [dataSource, setDataSource] = useState<'api' | 'props' | 'fallback'>('api');

  // Combined loading and error states (from props or internal)
  const isLoading = externalLoading || internalLoading;
  const error = externalError || internalError;

  // Fetch data from API when timeFrame changes
  useEffect(() => {
    // If external data is provided, use it instead of fetching
    if (data) {
      setChartData(data);
      setDataSource('props');
      return;
    }

    async function fetchGoldPriceData() {
      setInternalLoading(true);
      setInternalError(null);

      try {
        // Convert timeFrame to API period parameter
        const period = timeFrameToApiPeriod[activeTimeFrame] || 'month';
        
        // Fetch data from the API
        const response = await fetch(`/api/market/gold-price?period=${period}`);
        
        if (!response.ok) {
          throw new Error(`Failed to fetch gold price data: ${response.status}`);
        }
        
        const result = await response.json();
        
        if (!result.success) {
          throw new Error(result.error || 'Failed to fetch gold price data');
        }
        
        // Transform API data to match our component's format
        const formattedData = result.data.map((item: any) => {
          const date = new Date(item.timestamp);
          
          // Format the date based on timeFrame
          let formattedDate;
          if (activeTimeFrame === '1D') {
            formattedDate = new Intl.DateTimeFormat('fa-IR', { 
              hour: '2-digit', 
              minute: '2-digit' 
            }).format(date);
          } else if (activeTimeFrame === '1W') {
            formattedDate = new Intl.DateTimeFormat('fa-IR', { 
              weekday: 'short' 
            }).format(date);
          } else {
            formattedDate = new Intl.DateTimeFormat('fa-IR', { 
              year: 'numeric',
              month: 'short',
              day: 'numeric'
            }).format(date);
          }
          
          return {
            date: formattedDate,
            price: item.price
          };
        });
        
        if (formattedData.length > 0) {
          setChartData(formattedData);
          setDataSource('api');
        } else {
          throw new Error('No data returned from API');
        }
      } catch (err) {
        console.error('Error fetching gold price data:', err);
        setInternalError(err instanceof Error ? err.message : 'Failed to fetch gold price data');
        
        // Only use mockGoldData as last resort if we have no data yet
        if (chartData.length === 0) {
          console.warn('Using mock gold data as fallback');
          setChartData(mockGoldData);
          setDataSource('fallback');
        }
      } finally {
        setInternalLoading(false);
      }
    }

    fetchGoldPriceData();
  }, [data, activeTimeFrame, chartData.length]);

  // Handle time frame change
  const handleTimeFrameChange = (newTimeFrame: '1D' | '1W' | '1M' | '3M' | '1Y' | 'ALL') => {
    setActiveTimeFrame(newTimeFrame);
    if (onTimeFrameChange) {
      onTimeFrameChange(newTimeFrame);
    }
  };

  // Format the y-axis tick values to show currency in short form
  const formatYAxisTick = (value: number) => {
    if (value >= 1000000) {
      return `${(value / 1000000).toFixed(1)}M`;
    }
    return value.toLocaleString();
  };

  // Format the tooltip value to show full currency value
  const formatTooltipValue = (value: number) => {
    return `${value.toLocaleString()} Toman`;
  };

  if (isLoading) {
    return (
      <div className="flex justify-center items-center h-64 w-full bg-gray-50 rounded-lg">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gold-500"></div>
      </div>
    );
  }

  if (error && chartData.length === 0) {
    return (
      <div className="flex justify-center items-center h-64 w-full bg-red-50 rounded-lg">
        <p className="text-red-500">{error}</p>
      </div>
    );
  }

  return (
    <div className="w-full bg-white rounded-lg shadow-sm p-4">
      <div className="flex justify-between items-center mb-4">
        <h3 className="text-lg font-medium text-gray-900">Gold Price Chart</h3>
        <div className="flex space-x-1">
          {timeFrameOptions.map((option) => (
            <button
              key={option}
              onClick={() => handleTimeFrameChange(option)}
              className={`px-2 py-1 text-xs rounded ${
                activeTimeFrame === option
                  ? 'bg-gold-500 text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              {option}
            </button>
          ))}
        </div>
      </div>
      
      {dataSource === 'fallback' && (
        <div className="mb-2 text-xs text-amber-600 bg-amber-50 p-1 rounded">
          Showing sample data. Unable to load real-time data.
        </div>
      )}
      
      <ResponsiveContainer width="100%" height={height}>
        <LineChart
          data={chartData}
          margin={{
            top: 5,
            right: 20,
            left: 20,
            bottom: 5,
          }}
        >
          <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
          <XAxis 
            dataKey="date" 
            tick={{ fontSize: 12 }} 
            tickLine={false}
            axisLine={{ stroke: '#E0E0E0' }}
          />
          <YAxis 
            tickFormatter={formatYAxisTick}
            tick={{ fontSize: 12 }} 
            tickLine={false}
            axisLine={{ stroke: '#E0E0E0' }}
          />
          <Tooltip 
            formatter={formatTooltipValue} 
            labelFormatter={(label: string) => `Date: ${label}`}
            contentStyle={{ 
              backgroundColor: 'white', 
              border: 'none', 
              borderRadius: '8px', 
              boxShadow: '0 2px 8px rgba(0, 0, 0, 0.15)' 
            }}
          />
          <Legend />
          <Line
            type="monotone"
            dataKey="price"
            stroke="#DAA520"
            strokeWidth={2}
            activeDot={{ r: 6, fill: '#DAA520', stroke: 'white', strokeWidth: 2 }}
            dot={false}
            name="Gold Price"
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
} 