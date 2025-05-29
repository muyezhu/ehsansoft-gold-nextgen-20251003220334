import { PriceDataPoint } from '@/components/charts/PriceChart';

/**
 * Calculates the Simple Moving Average (SMA) for a given data series
 */
export const calculateSMA = (data: PriceDataPoint[], period: number, key: string = 'price') => {
  return data.map((point, index) => {
    if (index < period - 1) return { ...point, [`sma-${period}`]: null };
    
    const sum = data
      .slice(index - period + 1, index + 1)
      .reduce((acc, curr) => acc + (curr[key] || 0), 0);
    
    return { ...point, [`sma-${period}`]: sum / period };
  });
};

/**
 * Calculates the Exponential Moving Average (EMA) for a given data series
 */
export const calculateEMA = (data: PriceDataPoint[], period: number, key: string = 'price') => {
  const k = 2 / (period + 1);
  let ema = data[0][key];
  
  return data.map((point, index) => {
    if (index === 0) return { ...point, [`ema-${period}`]: point[key] };
    
    ema = point[key] * k + ema * (1 - k);
    return { ...point, [`ema-${period}`]: ema };
  });
};

/**
 * Calculates the Relative Strength Index (RSI) for a given data series
 */
export const calculateRSI = (data: PriceDataPoint[], period: number = 14, key: string = 'price') => {
  if (data.length <= period) {
    return data.map(point => ({ ...point, rsi: null }));
  }

  // Calculate price changes
  const changes = data.map((point, index) => {
    if (index === 0) return 0;
    return point[key] - data[index - 1][key];
  });

  // Calculate gains and losses
  const gains = changes.map(change => change > 0 ? change : 0);
  const losses = changes.map(change => change < 0 ? Math.abs(change) : 0);

  // Calculate average gains and losses
  let avgGain = gains.slice(1, period + 1).reduce((sum, gain) => sum + gain, 0) / period;
  let avgLoss = losses.slice(1, period + 1).reduce((sum, loss) => sum + loss, 0) / period;

  const result = [...data];

  // Set initial null values for RSI
  for (let i = 0; i < period; i++) {
    result[i] = { ...result[i], rsi: null };
  }

  // Calculate first RSI
  if (avgLoss === 0) {
    result[period] = { ...result[period], rsi: 100 };
  } else {
    const rs = avgGain / avgLoss;
    result[period] = { ...result[period], rsi: 100 - (100 / (1 + rs)) };
  }

  // Calculate remaining RSI values
  for (let i = period + 1; i < data.length; i++) {
    avgGain = ((avgGain * (period - 1)) + gains[i]) / period;
    avgLoss = ((avgLoss * (period - 1)) + losses[i]) / period;

    if (avgLoss === 0) {
      result[i] = { ...result[i], rsi: 100 };
    } else {
      const rs = avgGain / avgLoss;
      result[i] = { ...result[i], rsi: 100 - (100 / (1 + rs)) };
    }
  }

  return result;
};

/**
 * Calculates the Moving Average Convergence Divergence (MACD) for a given data series
 */
export const calculateMACD = (data: PriceDataPoint[], fastPeriod: number = 12, slowPeriod: number = 26, signalPeriod: number = 9, key: string = 'price') => {
  // Calculate EMAs
  let fastEMA = calculateEMA(data, fastPeriod, key);
  let slowEMA = calculateEMA(data, slowPeriod, key);

  // Calculate MACD line
  let macdLine = fastEMA.map((point, index) => {
    const fast = point[`ema-${fastPeriod}`];
    const slow = slowEMA[index][`ema-${slowPeriod}`];
    
    if (fast === null || slow === null) {
      return { ...point, macd: null, macdSignal: null, macdHistogram: null };
    }
    
    return { ...point, macd: fast - slow };
  });

  // Calculate signal line (EMA of MACD line)
  const macdValues = macdLine.map(point => point.macd);
  const signalLineData = macdLine.map((point, index) => {
    if (index < slowPeriod - 1 || point.macd === null) {
      return { ...point, macdSignal: null, macdHistogram: null };
    }

    if (index === slowPeriod - 1) {
      // Initialize signal line with first MACD value
      return { ...point, macdSignal: point.macd, macdHistogram: 0 };
    }

    // EMA calculation for signal line
    const prevSignal = macdLine[index - 1].macdSignal;
    if (prevSignal === null) return { ...point, macdSignal: null, macdHistogram: null };
    
    const k = 2 / (signalPeriod + 1);
    const signal = (point.macd - prevSignal) * k + prevSignal;
    
    // Calculate histogram (MACD - Signal)
    const histogram = point.macd - signal;
    
    return { ...point, macdSignal: signal, macdHistogram: histogram };
  });

  return signalLineData;
};

/**
 * Calculates Bollinger Bands for a given data series
 */
export const calculateBollingerBands = (data: PriceDataPoint[], period: number = 20, stdDev: number = 2, key: string = 'price') => {
  // First calculate SMA
  const smaData = calculateSMA(data, period, key);
  
  // Calculate standard deviation for each point
  return smaData.map((point, index) => {
    if (index < period - 1) {
      return { 
        ...point, 
        bollingerMiddle: null, 
        bollingerUpper: null, 
        bollingerLower: null 
      };
    }
    
    const sma = point[`sma-${period}`];
    
    // Get the subset of data for standard deviation calculation
    const subset = data.slice(index - period + 1, index + 1);
    
    // Calculate sum of squared differences from mean
    const squaredDifferences = subset.map(item => Math.pow(item[key] - sma, 2));
    const sumSquaredDiff = squaredDifferences.reduce((sum, value) => sum + value, 0);
    
    // Calculate standard deviation
    const standardDeviation = Math.sqrt(sumSquaredDiff / period);
    
    // Calculate upper and lower bands
    const upperBand = sma + (standardDeviation * stdDev);
    const lowerBand = sma - (standardDeviation * stdDev);
    
    return {
      ...point,
      bollingerMiddle: sma,
      bollingerUpper: upperBand,
      bollingerLower: lowerBand
    };
  });
};

/**
 * Calculates Average True Range (ATR) for a given data series
 */
export const calculateATR = (data: PriceDataPoint[], period: number = 14) => {
  if (!data[0].high || !data[0].low || !data[0].close) {
    throw new Error('Data must include high, low, and close properties for ATR calculation');
  }

  // Calculate True Range for each point
  const trData = data.map((point, index) => {
    if (index === 0) {
      return { ...point, tr: point.high - point.low };
    }

    // TR is the greatest of:
    // 1. Current high - current low
    // 2. |Current high - previous close|
    // 3. |Current low - previous close|
    const prevClose = data[index - 1].close;
    const tr = Math.max(
      point.high - point.low,
      Math.abs(point.high - prevClose),
      Math.abs(point.low - prevClose)
    );

    return { ...point, tr };
  });

  // Calculate ATR using Wilder's smoothing method
  let atr = trData[0].tr;
  const result = trData.map((point, index) => {
    if (index === 0) {
      return { ...point, atr: null };
    }

    if (index < period) {
      // Simple average for initial period
      const sumTR = trData.slice(0, index + 1).reduce((sum, p) => sum + p.tr, 0);
      atr = sumTR / (index + 1);
    } else {
      // Wilder's smoothing method
      atr = ((atr * (period - 1)) + point.tr) / period;
    }

    return { ...point, atr };
  });

  return result;
};

/**
 * Calculates Ichimoku Cloud components
 */
export const calculateIchimokuCloud = (data: PriceDataPoint[], tenkanPeriod: number = 9, kijunPeriod: number = 26, senkouSpanBPeriod: number = 52, displacement: number = 26) => {
  if (data.length < Math.max(tenkanPeriod, kijunPeriod, senkouSpanBPeriod) + displacement) {
    return data.map(point => ({ 
      ...point, 
      tenkanSen: null, 
      kijunSen: null, 
      senkouSpanA: null, 
      senkouSpanB: null, 
      chikouSpan: null 
    }));
  }

  const getHighLow = (subset: PriceDataPoint[]) => {
    const high = Math.max(...subset.map(p => p.high));
    const low = Math.min(...subset.map(p => p.low));
    return { high, low };
  };

  // Calculate components
  const result = data.map((point, index) => {
    // Tenkan-sen (Conversion Line): (highest high + lowest low) / 2 for tenkanPeriod
    let tenkanSen = null;
    if (index >= tenkanPeriod - 1) {
      const { high, low } = getHighLow(data.slice(index - tenkanPeriod + 1, index + 1));
      tenkanSen = (high + low) / 2;
    }

    // Kijun-sen (Base Line): (highest high + lowest low) / 2 for kijunPeriod
    let kijunSen = null;
    if (index >= kijunPeriod - 1) {
      const { high, low } = getHighLow(data.slice(index - kijunPeriod + 1, index + 1));
      kijunSen = (high + low) / 2;
    }

    // Senkou Span A (Leading Span A): (Tenkan-sen + Kijun-sen) / 2, displaced forward
    let senkouSpanA = null;
    if (tenkanSen !== null && kijunSen !== null) {
      senkouSpanA = (tenkanSen + kijunSen) / 2;
    }

    // Senkou Span B (Leading Span B): (highest high + lowest low) / 2 for senkouSpanBPeriod, displaced forward
    let senkouSpanB = null;
    if (index >= senkouSpanBPeriod - 1) {
      const { high, low } = getHighLow(data.slice(index - senkouSpanBPeriod + 1, index + 1));
      senkouSpanB = (high + low) / 2;
    }

    // Chikou Span (Lagging Span): Current closing price, displaced backwards
    let chikouSpan = null;
    if (index + displacement < data.length) {
      chikouSpan = point.close;
    }

    return {
      ...point,
      tenkanSen,
      kijunSen,
      senkouSpanA,
      senkouSpanB,
      chikouSpan
    };
  });

  // Displace Senkou Spans forward
  for (let i = 0; i < result.length; i++) {
    if (i + displacement < result.length) {
      result[i + displacement].senkouSpanA = result[i].senkouSpanA;
      result[i + displacement].senkouSpanB = result[i].senkouSpanB;
    }
  }

  // Displace Chikou Span backward
  for (let i = displacement; i < result.length; i++) {
    if (i - displacement >= 0) {
      result[i - displacement].chikouSpan = result[i].close;
    }
  }

  return result;
};

/**
 * Calculates On-Balance Volume (OBV) for a given data series
 */
export const calculateOBV = (data: PriceDataPoint[]) => {
  if (!data[0].volume || !data[0].close) {
    throw new Error('Data must include volume and close properties for OBV calculation');
  }

  let obv = 0;
  return data.map((point, index) => {
    if (index === 0) {
      return { ...point, obv: point.volume };
    }

    const prevClose = data[index - 1].close;
    const currentClose = point.close;

    if (currentClose > prevClose) {
      // Price up, add volume
      obv += point.volume;
    } else if (currentClose < prevClose) {
      // Price down, subtract volume
      obv -= point.volume;
    }
    // If closes are equal, OBV remains the same

    return { ...point, obv };
  });
};

/**
 * Calculates Fibonacci Retracement levels based on high and low points
 */
export const calculateFibonacciLevels = (highestPrice: number, lowestPrice: number) => {
  const priceDifference = highestPrice - lowestPrice;
  
  return {
    level0: highestPrice,                            // 0%
    level236: highestPrice - (priceDifference * 0.236), // 23.6%
    level382: highestPrice - (priceDifference * 0.382), // 38.2%
    level50: highestPrice - (priceDifference * 0.5),    // 50%
    level618: highestPrice - (priceDifference * 0.618), // 61.8%
    level100: lowestPrice                            // 100%
  };
}; 