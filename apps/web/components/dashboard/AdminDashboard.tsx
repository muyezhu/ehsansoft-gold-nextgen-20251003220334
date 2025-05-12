'use client';

import { useState, useEffect } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, LineChart, Line, PieChart, Pie, Cell } from 'recharts';

// Sample data for demonstration
const sampleTradingVolume = [
  { name: 'Jan', volume: 1200000 },
  { name: 'Feb', volume: 1800000 },
  { name: 'Mar', volume: 2200000 },
  { name: 'Apr', volume: 2800000 },
  { name: 'May', volume: 3100000 },
  { name: 'Jun', volume: 2600000 },
  { name: 'Jul', volume: 3500000 },
];

const sampleUserGrowth = [
  { name: 'Jan', users: 2400 },
  { name: 'Feb', users: 2800 },
  { name: 'Mar', users: 3200 },
  { name: 'Apr', users: 4000 },
  { name: 'May', users: 4800 },
  { name: 'Jun', users: 5400 },
  { name: 'Jul', users: 6200 },
];

const sampleProductDistribution = [
  { name: 'Gold', value: 60 },
  { name: 'Silver', value: 25 },
  { name: 'Platinum', value: 10 },
  { name: 'Other', value: 5 },
];

const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042'];

// Card component for dashboard stats
const StatCard = ({ title, value, change, changeType }: { 
  title: string; 
  value: string; 
  change: string; 
  changeType: 'positive' | 'negative' | 'neutral' 
}) => {
  const changeColor = 
    changeType === 'positive' ? 'text-green-500' : 
    changeType === 'negative' ? 'text-red-500' : 
    'text-gray-500';
  
  const changeIcon = 
    changeType === 'positive' ? '↑' : 
    changeType === 'negative' ? '↓' : 
    '→';
  
  return (
    <div className="bg-white p-6 rounded-lg shadow-md">
      <h3 className="text-gray-500 text-sm font-medium mb-2">{title}</h3>
      <div className="flex items-baseline">
        <span className="text-3xl font-semibold">{value}</span>
        <span className={`ml-2 ${changeColor} text-sm font-medium flex items-center`}>
          {changeIcon} {change}
        </span>
      </div>
    </div>
  );
};

export default function AdminDashboard() {
  const [isLoading, setIsLoading] = useState(true);
  
  // Simulate data loading
  useEffect(() => {
    const timer = setTimeout(() => {
      setIsLoading(false);
    }, 1500);
    
    return () => clearTimeout(timer);
  }, []);
  
  if (isLoading) {
    return (
      <div className="p-6 max-w-7xl mx-auto">
        <div className="animate-pulse">
          <div className="h-8 bg-gray-200 rounded w-1/4 mb-6"></div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="h-32 bg-gray-200 rounded"></div>
            ))}
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
            {[...Array(2)].map((_, i) => (
              <div key={i} className="h-80 bg-gray-200 rounded"></div>
            ))}
          </div>
          <div className="h-80 bg-gray-200 rounded"></div>
        </div>
      </div>
    );
  }
  
  return (
    <div className="p-6 max-w-7xl mx-auto">
      <h1 className="text-2xl font-bold mb-6">Admin Dashboard</h1>
      
      {/* Stats Overview */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <StatCard 
          title="Total Trading Volume" 
          value="$17,200,000" 
          change="12.5%" 
          changeType="positive" 
        />
        <StatCard 
          title="Active Users" 
          value="6,248" 
          change="8.3%" 
          changeType="positive" 
        />
        <StatCard 
          title="Avg. Transaction Size" 
          value="$2,850" 
          change="3.2%" 
          changeType="positive" 
        />
        <StatCard 
          title="Pending KYC" 
          value="123" 
          change="5.1%" 
          changeType="negative" 
        />
      </div>
      
      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
        {/* Trading Volume Chart */}
        <div className="bg-white p-6 rounded-lg shadow-md">
          <h2 className="text-lg font-semibold mb-4">Monthly Trading Volume</h2>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={sampleTradingVolume}
                margin={{ top: 5, right: 30, left: 20, bottom: 5 }}
              >
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" />
                <YAxis 
                  tickFormatter={(value) => 
                    new Intl.NumberFormat('en', {
                      notation: 'compact',
                      compactDisplay: 'short'
                    }).format(value)
                  }
                />
                <Tooltip 
                  formatter={(value: number) => 
                    new Intl.NumberFormat('en-US', {
                      style: 'currency',
                      currency: 'USD',
                      maximumFractionDigits: 0
                    }).format(value)
                  }
                />
                <Legend />
                <Bar dataKey="volume" fill="#0088FE" name="Trading Volume" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
        
        {/* User Growth Chart */}
        <div className="bg-white p-6 rounded-lg shadow-md">
          <h2 className="text-lg font-semibold mb-4">User Growth</h2>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart
                data={sampleUserGrowth}
                margin={{ top: 5, right: 30, left: 20, bottom: 5 }}
              >
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" />
                <YAxis />
                <Tooltip />
                <Legend />
                <Line 
                  type="monotone" 
                  dataKey="users" 
                  stroke="#00C49F" 
                  activeDot={{ r: 8 }}
                  name="Active Users" 
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
      
      {/* Product Distribution */}
      <div className="bg-white p-6 rounded-lg shadow-md">
        <h2 className="text-lg font-semibold mb-4">Product Distribution</h2>
        <div className="h-72">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={sampleProductDistribution}
                cx="50%"
                cy="50%"
                labelLine={false}
                outerRadius={100}
                fill="#8884d8"
                dataKey="value"
                label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
              >
                {sampleProductDistribution.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip 
                formatter={(value: number) => `${value}%`}
              />
              <Legend />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </div>
      
      {/* Recent Activity */}
      <div className="bg-white p-6 rounded-lg shadow-md mt-8">
        <h2 className="text-lg font-semibold mb-4">Recent Activity</h2>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Timestamp</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">User</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Activity</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Amount</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {[
                { id: 1, time: '2025-04-14 09:23', user: 'john.doe', activity: 'Purchase', amount: '$1,250.00', status: 'Completed' },
                { id: 2, time: '2025-04-14 08:17', user: 'sarah.smith', activity: 'Withdrawal', amount: '$780.50', status: 'Processing' },
                { id: 3, time: '2025-04-14 08:05', user: 'mike.johnson', activity: 'Deposit', amount: '$2,500.00', status: 'Completed' },
                { id: 4, time: '2025-04-14 07:52', user: 'emily.wilson', activity: 'KYC Submission', amount: '-', status: 'Pending Review' },
                { id: 5, time: '2025-04-14 07:30', user: 'david.brown', activity: 'Purchase', amount: '$875.25', status: 'Completed' },
              ].map((activity) => (
                <tr key={activity.id}>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{activity.time}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{activity.user}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{activity.activity}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{activity.amount}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm">
                    <span 
                      className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full 
                        ${activity.status === 'Completed' ? 'bg-green-100 text-green-800' : 
                          activity.status === 'Processing' ? 'bg-yellow-100 text-yellow-800' : 
                          'bg-blue-100 text-blue-800'}`}
                    >
                      {activity.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
} 