import { useState, useEffect, useMemo, useCallback } from "react";
import { useAccount } from "wagmi";
import { useTokens } from "../blockchain/ico/fetchGraphICO.js";
import {
  getCurrentPrice,
  calculatePriceChange,
} from "../utils/portfolioUtils.js";
import batchBalanceService from "../blockchain/fetchERCdata.js";

export const usePortfolioAnalytics = () => {
  const { address: userAddress } = useAccount();
  const [balances, setBalances] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [currency, setCurrency] = useState("USD"); // USD or MON

  const { data: tokensData, isLoading: tokensLoading } = useTokens();

  const allTokens = useMemo(() => {
    if (!tokensData?.data) return [];
    return tokensData.data;
  }, [tokensData]);

  const tokenAddresses = useMemo(() => {
    return allTokens.map((token) => token.id);
  }, [allTokens]);

  const fetchUserBalances = useCallback(async () => {
    if (!userAddress || !tokenAddresses.length) return;

    try {
      setLoading(true);
      setError(null);

      const balanceResult = await batchBalanceService.getBatchBalances(
        userAddress,
        tokenAddresses
      );

      setBalances(balanceResult.balances || []);
    } catch (err) {
      setError(err.message);
      console.error("Error fetching balances:", err);
    } finally {
      setLoading(false);
    }
  }, [userAddress, tokenAddresses]);

  const enrichedBalances = useMemo(() => {
    if (!balances.length || !allTokens.length) return [];

    return balances
      .map((balance) => {
        const tokenData = allTokens.find(
          (token) =>
            token.id.toLowerCase() === balance.tokenAddress.toLowerCase()
        );

        if (!tokenData) return null;

        const currentPrice = getCurrentPrice(tokenData, currency);

        const priceChange = calculatePriceChange(tokenData);

        const formattedBalance = batchBalanceService.formatBalance(
          balance.balance,
          parseInt(tokenData.decimals)
        );

        const portfolioValue = parseFloat(formattedBalance) * currentPrice;

        return {
          ...balance,
          tokenData,
          formattedBalance: parseFloat(formattedBalance),
          currentPrice,
          priceChange,
          portfolioValue,
          symbol: tokenData.symbol,
          name: tokenData.name,
          decimals: parseInt(tokenData.decimals),
        };
      })
      .filter(Boolean)
      .sort((a, b) => b.portfolioValue - a.portfolioValue);
  }, [balances, allTokens, currency]);

  const totalPortfolioValue = useMemo(() => {
    return enrichedBalances.reduce(
      (sum, token) => sum + token.portfolioValue,
      0
    );
  }, [enrichedBalances]);

  useEffect(() => {
    fetchUserBalances();
  }, [fetchUserBalances]);

  return {
    userAddress,
    balances: enrichedBalances,
    totalPortfolioValue,
    loading: loading || tokensLoading,
    error,
    currency,
    setCurrency,
    refreshBalances: fetchUserBalances,
    hasBalances: enrichedBalances.length > 0,
  };
};
