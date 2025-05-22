import { NextResponse } from 'next/server';

export async function GET(request: Request) {
  try {
    // Parse query parameters
    const { searchParams } = new URL(request.url);
    const period = searchParams.get('period') || 'week'; // 'day', 'week', 'month', 'year'
    
    // Generate appropriate mock data based on the period
    const analyticsData = generateMockAnalytics(period);
    
    return NextResponse.json({
      success: true,
      data: analyticsData
    });
    
  } catch (error) {
    console.error('Error fetching analytics data:', error);
    return NextResponse.json({ error: 'Failed to fetch analytics data' }, { status: 500 });
  }
}

// Helper function to generate mock analytics data
function generateMockAnalytics(period: string) {
  let dataPoints: number;
  let interval: string;
  let startDate = new Date();
  
  switch (period) {
    case 'day':
      dataPoints = 24; // 24 hours
      interval = 'hour';
      startDate.setHours(0, 0, 0, 0); // Start of the day
      break;
    case 'week':
      dataPoints = 7; // 7 days
      interval = 'day';
      startDate.setDate(startDate.getDate() - 6); // Last 7 days
      startDate.setHours(0, 0, 0, 0);
      break;
    case 'month':
      dataPoints = 30; // 30 days
      interval = 'day';
      startDate.setDate(startDate.getDate() - 29); // Last 30 days
      startDate.setHours(0, 0, 0, 0);
      break;
    case 'year':
      dataPoints = 12; // 12 months
      interval = 'month';
      startDate = new Date(new Date().getFullYear(), 0, 1); // Start of the year
      break;
    default:
      dataPoints = 7;
      interval = 'day';
      startDate.setDate(startDate.getDate() - 6);
  }
  
  // Generate the time series data
  const timeSeriesData = generateTimeSeriesData(startDate, dataPoints, interval);
  
  return {
    userMetrics: {
      newUsers: {
        total: timeSeriesData.newUsers.reduce((sum, data) => sum + data.value, 0),
        trend: calculateTrend(timeSeriesData.newUsers),
        timeSeries: timeSeriesData.newUsers
      },
      activeUsers: {
        total: timeSeriesData.activeUsers[timeSeriesData.activeUsers.length - 1].value,
        trend: calculateTrend(timeSeriesData.activeUsers),
        timeSeries: timeSeriesData.activeUsers
      },
      retentionRate: {
        value: 75 + Math.random() * 10, // 75-85%
        trend: Math.random() > 0.5 ? 2.1 : -1.5,
        timeSeries: timeSeriesData.retentionRate
      }
    },
    financialMetrics: {
      revenue: {
        total: timeSeriesData.revenue.reduce((sum, data) => sum + data.value, 0),
        trend: calculateTrend(timeSeriesData.revenue),
        timeSeries: timeSeriesData.revenue
      },
      transactionVolume: {
        total: timeSeriesData.transactionVolume.reduce((sum, data) => sum + data.value, 0),
        trend: calculateTrend(timeSeriesData.transactionVolume),
        timeSeries: timeSeriesData.transactionVolume
      },
      averageOrderValue: {
        value: calculateAverageOrderValue(timeSeriesData.revenue, timeSeriesData.orderCount),
        trend: Math.random() > 0.5 ? 1.2 : -0.8,
        timeSeries: timeSeriesData.averageOrderValue
      }
    },
    tradingMetrics: {
      buyCount: {
        total: timeSeriesData.buyCount.reduce((sum, data) => sum + data.value, 0),
        trend: calculateTrend(timeSeriesData.buyCount),
        timeSeries: timeSeriesData.buyCount
      },
      sellCount: {
        total: timeSeriesData.sellCount.reduce((sum, data) => sum + data.value, 0),
        trend: calculateTrend(timeSeriesData.sellCount),
        timeSeries: timeSeriesData.sellCount
      },
      totalGoldVolume: {
        total: timeSeriesData.goldVolume.reduce((sum, data) => sum + data.value, 0),
        trend: calculateTrend(timeSeriesData.goldVolume),
        timeSeries: timeSeriesData.goldVolume
      }
    },
    period,
    interval
  };
}

// Helper to generate time series data
function generateTimeSeriesData(startDate: Date, dataPoints: number, interval: string) {
  const newUsers: Array<{date: string, value: number}> = [];
  const activeUsers: Array<{date: string, value: number}> = [];
  const retentionRate: Array<{date: string, value: number}> = [];
  const revenue: Array<{date: string, value: number}> = [];
  const transactionVolume: Array<{date: string, value: number}> = [];
  const orderCount: Array<{date: string, value: number}> = [];
  const averageOrderValue: Array<{date: string, value: number}> = [];
  const buyCount: Array<{date: string, value: number}> = [];
  const sellCount: Array<{date: string, value: number}> = [];
  const goldVolume: Array<{date: string, value: number}> = [];
  
  // Base values with some randomness
  let cumulativeActiveUsers = 10000 + Math.floor(Math.random() * 2000);
  
  for (let i = 0; i < dataPoints; i++) {
    const currentDate = new Date(startDate);
    
    // Adjust date based on interval
    if (interval === 'hour') {
      currentDate.setHours(currentDate.getHours() + i);
    } else if (interval === 'day') {
      currentDate.setDate(currentDate.getDate() + i);
    } else if (interval === 'month') {
      currentDate.setMonth(currentDate.getMonth() + i);
    }
    
    const dateStr = currentDate.toISOString();
    
    // Generate data with some randomness but trends
    const newUserCount = Math.floor(10 + Math.random() * 30) * (interval === 'hour' ? 1 : 5);
    cumulativeActiveUsers += newUserCount - Math.floor(Math.random() * newUserCount * 0.3);
    
    const dailyOrderCount = Math.floor(50 + Math.random() * 30) * (interval === 'hour' ? 1 : 8);
    const dailyBuyCount = Math.floor(dailyOrderCount * (0.4 + Math.random() * 0.2));
    const dailySellCount = dailyOrderCount - dailyBuyCount;
    
    const dailyVolume = Math.floor(1000000 + Math.random() * 500000) * (interval === 'hour' ? 1 : 10);
    const dailyGoldVolume = parseFloat((0.5 + Math.random() * 1.5).toFixed(3)) * (interval === 'hour' ? 1 : 5);
    
    // Calculate average order value
    const dailyAverageOrderValue = dailyOrderCount > 0 ? dailyVolume / dailyOrderCount : 0;
    const dailyRetentionRate = 70 + Math.random() * 15;
    
    newUsers.push({ date: dateStr, value: newUserCount });
    activeUsers.push({ date: dateStr, value: cumulativeActiveUsers });
    retentionRate.push({ date: dateStr, value: dailyRetentionRate });
    revenue.push({ date: dateStr, value: dailyVolume });
    transactionVolume.push({ date: dateStr, value: dailyVolume });
    orderCount.push({ date: dateStr, value: dailyOrderCount });
    averageOrderValue.push({ date: dateStr, value: dailyAverageOrderValue });
    buyCount.push({ date: dateStr, value: dailyBuyCount });
    sellCount.push({ date: dateStr, value: dailySellCount });
    goldVolume.push({ date: dateStr, value: dailyGoldVolume });
  }
  
  return {
    newUsers,
    activeUsers,
    retentionRate,
    revenue,
    transactionVolume,
    orderCount,
    averageOrderValue,
    buyCount,
    sellCount,
    goldVolume
  };
}

// Helper to calculate trend percentage
function calculateTrend(data: Array<{date: string, value: number}>): number {
  if (data.length < 2) return 0;
  
  const first = data[0].value;
  const last = data[data.length - 1].value;
  
  if (first === 0) return 0;
  
  return parseFloat(((last - first) / first * 100).toFixed(2));
}

// Helper to calculate average order value
function calculateAverageOrderValue(
  revenue: Array<{date: string, value: number}>, 
  orderCount: Array<{date: string, value: number}>
): number {
  const totalRevenue = revenue.reduce((sum, data) => sum + data.value, 0);
  const totalOrders = orderCount.reduce((sum, data) => sum + data.value, 0);
  
  return totalOrders > 0 ? Math.round(totalRevenue / totalOrders) : 0;
} 