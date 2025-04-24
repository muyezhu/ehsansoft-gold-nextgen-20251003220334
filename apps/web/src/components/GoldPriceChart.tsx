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
} from 'recharts';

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

// Mock data if none is provided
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

export default function GoldPriceChart({
  data,
  loading = false,
  error = null,
  height = 300,
  timeFrame = '1M',
  onTimeFrameChange,
}: GoldPriceChartProps) {
  const [chartData, setChartData] = useState<GoldPricePoint[]>([]);
  const [activeTimeFrame, setActiveTimeFrame] = useState<'1D' | '1W' | '1M' | '3M' | '1Y' | 'ALL'>(timeFrame);

  // Set chart data, using mock data if none provided
  useEffect(() => {
    setChartData(data || mockGoldData);
  }, [data]);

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

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64 w-full bg-gray-50 rounded-lg">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gold-500"></div>
      </div>
    );
  }

  if (error) {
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