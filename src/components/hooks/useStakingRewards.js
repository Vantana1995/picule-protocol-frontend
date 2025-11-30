import { useState, useMemo, useCallback } from "react";
import { useAccount } from "wagmi";
import {
  useAccountData,
  usePairs,
  formatAccountData,
} from "../blockchain/ico/fetchGraphICO.js";

export const useStakingRewards = () => {
  const { address: userAddress } = useAccount();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const { data: accountData, isLoading: accountLoading } =
    useAccountData(userAddress);
  const formattedAccount = formatAccountData(accountData);

  const { data: pairsData, isLoading: pairsLoading } = usePairs();

  const nftData = useMemo(() => {
    if (!accountData?.data?.ERC721tokens) return [];

    return accountData.data.ERC721tokens.map((nft) => ({
      id: nft.id,
      tokenId: nft.identifier,
    }));
  }, [accountData]);
  const calculateLPMetrics = useCallback(
    (pair, firstSnapshot, lastSnapshot) => {
      try {
        const currentBalance = parseFloat(
          lastSnapshot.liquidityTokenBalance || 0
        );
        const totalSupply = parseFloat(
          lastSnapshot.liquidityTokenTotalSupply || 0
        );

        const poolShare =
          totalSupply > 0 ? (currentBalance / totalSupply) * 100 : 0;

        const currentValueUSD =
          (parseFloat(lastSnapshot.reserveUSD || 0) * poolShare) / 100;

        const initialValueUSD =
          parseFloat(firstSnapshot.reserveUSD || 0) *
          (parseFloat(firstSnapshot.liquidityTokenBalance || 0) /
            parseFloat(firstSnapshot.liquidityTokenTotalSupply || 1));

        const pnlUSD = currentValueUSD - initialValueUSD;
        const pnlPercentage =
          initialValueUSD > 0 ? (pnlUSD / initialValueUSD) * 100 : 0;

        const initialToken0Price = parseFloat(
          firstSnapshot.token0PriceUSD || 0
        );
        const initialToken1Price = parseFloat(
          firstSnapshot.token1PriceUSD || 0
        );

        // ✅ FIXED: Use derivedUSD directly instead of multiplying token prices
        // Previous bug: token0Price * token1.derivedUSD was double-counting
        // token0Price is already in terms of token1, so multiplying again is wrong
        const currentToken0Price = parseFloat(pair.token0.derivedUSD || 0);
        const currentToken1Price = parseFloat(pair.token1.derivedUSD || 0);

        let impermanentLoss = 0;
        if (
          initialToken0Price > 0 &&
          initialToken1Price > 0 &&
          currentToken0Price > 0 &&
          currentToken1Price > 0
        ) {
          const priceRatio =
            currentToken0Price /
            currentToken1Price /
            (initialToken0Price / initialToken1Price);
          impermanentLoss =
            ((2 * Math.sqrt(priceRatio)) / (1 + priceRatio) - 1) * 100;
        }

        return {
          id: `${userAddress.toLowerCase()}-${pair.id}`,
          pairId: pair.id,
          pairAddress: pair.id,
          token0: {
            symbol: pair.token0.symbol,
            name: pair.token0.name,
            address: pair.token0.id,
          },
          token1: {
            symbol: pair.token1.symbol,
            name: pair.token1.name,
            address: pair.token1.id,
          },
          liquidityTokenBalance: currentBalance,
          poolShare,
          currentValueUSD,
          initialValueUSD,
          pnlUSD,
          pnlPercentage,
          impermanentLoss,
          createdAt: firstSnapshot.timestamp,
          lastUpdated: lastSnapshot.timestamp,
          pair: pair,
        };
      } catch (error) {
        console.error("Error calculating LP metrics:", error);
        return null;
      }
    },
    [userAddress]
  );
  const liquidityPositions = useMemo(() => {
    if (!userAddress || !pairsData?.data || !Array.isArray(pairsData.data)) {
      return [];
    }

    const userLPPositions = [];

    pairsData.data.forEach((pair) => {
      if (!pair.liquidityPositionSnapshots) return;

      const userSnapshots = pair.liquidityPositionSnapshots.filter(
        (snapshot) =>
          snapshot.account.id.toLowerCase() === userAddress.toLowerCase()
      );

      if (userSnapshots.length === 0) return;

      const sortedSnapshots = userSnapshots.sort(
        (a, b) => a.timestamp - b.timestamp
      );

      const firstSnapshot = sortedSnapshots[0];
      const lastSnapshot = sortedSnapshots[sortedSnapshots.length - 1];
      const position = calculateLPMetrics(pair, firstSnapshot, lastSnapshot);

      if (position) {
        userLPPositions.push(position);
      }
    });

    return userLPPositions;
  }, [userAddress, pairsData, calculateLPMetrics]);

  const stakingStats = useMemo(() => {
    const totalNFTs = nftData.length;
    const totalLPPositions = liquidityPositions.length;
    const totalLPValueUSD = liquidityPositions.reduce(
      (sum, pos) => sum + pos.currentValueUSD,
      0
    );
    const totalPnLUSD = liquidityPositions.reduce(
      (sum, pos) => sum + pos.pnlUSD,
      0
    );
    const totalBonusClaims = formattedAccount?.bonusClaims?.length || 0;

    return {
      totalNFTs,
      totalLPPositions,
      totalLPValueUSD,
      totalPnLUSD,
      totalBonusClaims,
      averagePnLPercentage:
        liquidityPositions.length > 0
          ? liquidityPositions.reduce(
              (sum, pos) => sum + pos.pnlPercentage,
              0
            ) / liquidityPositions.length
          : 0,
    };
  }, [nftData, liquidityPositions, formattedAccount]);

  const refreshData = useCallback(async () => {
    setLoading(true);
    setError(null);
    setLoading(false);
  }, []);

  return {
    userAddress,
    nftData,
    totalNFTs: nftData.length,
    liquidityPositions,
    stakingStats,
    loading: loading || accountLoading || pairsLoading,
    error,
    refreshData,
    hasNFTs: nftData.length > 0,
    hasLPPositions: liquidityPositions.length > 0,
    hasData: nftData.length > 0 || liquidityPositions.length > 0,
  };
};
