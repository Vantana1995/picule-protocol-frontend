/**
 * ✅ FIXED: Standardized decimal conversion utility
 * Converts token amounts from wei/smallest unit to human-readable format
 * @param {string|number} amount - Amount in smallest unit (wei)
 * @param {number} decimals - Token decimals (default 18)
 * @returns {number} Formatted amount as float
 */
export const formatTokenAmount = (amount, decimals = 18) => {
  if (!amount || amount === "0" || amount === 0) return 0;
  try {
    // Use BigInt for precision, then convert to float
    const amountBigInt = BigInt(amount);
    const divisor = BigInt(10) ** BigInt(decimals);
    const result = Number(amountBigInt) / Number(divisor);
    return result;
  } catch (error) {
    console.warn("Error formatting token amount:", error);
    return 0;
  }
};

export const getCurrentPrice = (tokenData, currency = 'USD') => {
  if (currency === 'MON') {
    return parseFloat(tokenData.derivedMON || 0);
  }
  
  // Получаем последнюю цену из исторических данных
  const latestPrice = getLatestPriceFromHistory(tokenData);
  return latestPrice || parseFloat(tokenData.derivedUSD || 0);
};
export const getLatestPriceFromHistory = (tokenData) => {

  if (tokenData.tokenMinuteData?.length > 0) {
    const latest = tokenData.tokenMinuteData[0];
    return parseFloat(latest.priceUSD || 0);
  }

  if (tokenData.tokenHourData?.length > 0) {
    const latest = tokenData.tokenHourData[0];
    return parseFloat(latest.priceUSD || 0);
  }

  if (tokenData.tokenDayData?.length > 0) {
    const latest = tokenData.tokenDayData[0];
    return parseFloat(latest.priceUSD || 0);
  }
  
  return 0;
};
export const calculatePriceChange = (tokenData) => {
  const currentPrice = getLatestPriceFromHistory(tokenData);
  
  if (!currentPrice) return { change: 0, percentChange: 0, isPositive: false };


  let oldPrice = null;
  

  // ✅ FIXED: Add array element existence check before accessing
  if (tokenData.tokenHourData?.length >= 24 && tokenData.tokenHourData[23]) {
    oldPrice = parseFloat(tokenData.tokenHourData[23].priceUSD || 0);
  }

  else if (tokenData.tokenDayData?.length >= 2 && tokenData.tokenDayData[1]) {
    oldPrice = parseFloat(tokenData.tokenDayData[1].priceUSD || 0);
  }

  // ✅ FIXED: Protect against division by zero when oldPrice is 0
  if (!oldPrice || oldPrice === 0) return { change: 0, percentChange: 0, isPositive: false };

  const change = currentPrice - oldPrice;
  const percentChange = (change / oldPrice) * 100;

  return {
    change,
    percentChange,
    isPositive: change >= 0,
    currentPrice,
    oldPrice
  };
};
export const getMiniChartData = (tokenData) => {
  
  if (!tokenData.tokenDayData?.length) return [];

  return tokenData.tokenDayData
    .slice(0, 7) 
    .reverse() 
    .map(day => ({
      timestamp: day.date,
      price: parseFloat(day.priceUSD || 0)
    }));
};
export const getTokenDetails = (tokenData, currency = 'USD') => {
  const latestDayData = tokenData.tokenDayData?.[0];
  
  if (!latestDayData) {
    return {
      totalLiquidity: 0,
      dailyVolume: 0
    };
  }

  if (currency === 'MON') {
    return {
      totalLiquidity: parseFloat(latestDayData.totalLiquidityMON || 0),
      dailyVolume: parseFloat(latestDayData.dailyVolumeMON || 0)
    };
  }

  return {
    totalLiquidity: parseFloat(latestDayData.totalLiquidityUSD || 0),
    dailyVolume: parseFloat(latestDayData.dailyVolumeUSD || 0),
    totalLiquidityToken: parseFloat(latestDayData.totalLiquidityToken || 0),
    dailyVolumeToken: parseFloat(latestDayData.dailyVolumeToken || 0)
  };
};