import { useState, useMemo, useEffect } from "react";
import {
  usePairs,
  useProjects,
  useAccountData,
} from "../../blockchain/ico/fetchGraphICO.js";
import { fetchTokensHistory } from "../../blockchain/ico/fetchGraphICO.js";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import DexStats from "./DexStats.jsx";
import TokensList from "./TokenList.jsx";
import TradeModal from "./TradeModal.jsx";
import LiquidityModal from "./LiquidityModal.jsx";
import { useAccount } from "wagmi";
import { fetchLegacyProjectData } from "../../blockchain/legacyProjectService.js";
import { useTheme } from "../../ui/ThemeContent.jsx";
import "./style/dex.css";

const WMON_ADDRESS = "0x7b79995e5f793A07Bc00c21412e50Ecae098E7f9";

const DexSection = () => {
  const [expandedTokens, setExpandedTokens] = useState(new Set());
  const [showTradeModal, setShowTradeModal] = useState(false);
  const [showLiquidityModal, setShowLiquidityModal] = useState(false);
  const [selectedToken, setSelectedToken] = useState(null);
  const [legacyProjectData, setLegacyProjectData] = useState(null);
  const { theme } = useTheme();

  const queryClient = useQueryClient();
  const { data: projectsData } = useProjects();
  const { address: userAddress } = useAccount();
  const { data: accountData } = useAccountData(userAddress);
  const {
    data: pairsData,
    isLoading: pairsLoading,
    error: pairsError,
  } = usePairs();

  useEffect(() => {
    const loadLegacyProject = async () => {
      const completedICOs = queryClient.getQueryData(["completedICOs"]) || [];
      const legacyICO = completedICOs.find(
        (ico) => ico.numOfRequest === 0 && ico.completed
      );

      if (legacyICO && !legacyProjectData) {
        try {
          const data = await fetchLegacyProjectData(legacyICO);
          setLegacyProjectData(data);
        } catch (error) {
          console.error("Failed to load legacy project data:", error);
        }
      }
    };

    loadLegacyProject();
  }, [queryClient, legacyProjectData]);

  const enhancedProjectsData = useMemo(() => {
    const serverProjects = projectsData?.data || [];
    if (legacyProjectData) {
      return [legacyProjectData, ...serverProjects];
    }

    return serverProjects;
  }, [projectsData, legacyProjectData]);

  const tokensData = useMemo(() => {
    if (!pairsData?.data) return [];
    const tokenMap = new Map();
    pairsData.data.forEach((pair) => {
      if (pair.token0.id.toLowerCase() !== WMON_ADDRESS.toLowerCase()) {
        const existingToken = tokenMap.get(pair.token0.id.toLowerCase());
        if (!existingToken) {
          tokenMap.set(pair.token0.id.toLowerCase(), {
            id: pair.token0.id,
            symbol: pair.token0.symbol,
            name: pair.token0.name,
            priceUSD:
              parseFloat(pair.token0Price) *
              parseFloat(pair.token1.derivedUSD || 0),
            volume24h: parseFloat(pair.volumeUSD || 0),
            pairs: [pair],
            reserve: parseFloat(pair.reserve0),
            reserveUSD: parseFloat(pair.reserveUSD),
          });
        } else {
          existingToken.pairs.push(pair);
          existingToken.volume24h += parseFloat(pair.volumeUSD || 0);
          existingToken.reserveUSD += parseFloat(pair.reserveUSD);
        }
      }
      if (pair.token1.id.toLowerCase() !== WMON_ADDRESS.toLowerCase()) {
        const existingToken = tokenMap.get(pair.token1.id.toLowerCase());
        if (!existingToken) {
          tokenMap.set(pair.token1.id.toLowerCase(), {
            id: pair.token1.id,
            symbol: pair.token1.symbol,
            name: pair.token1.name,
            priceUSD:
              parseFloat(pair.token1Price) *
              parseFloat(pair.token0.derivedUSD || 0),
            volume24h: parseFloat(pair.volumeUSD || 0),
            pairs: [pair],
            reserve: parseFloat(pair.reserve1),
            reserveUSD: parseFloat(pair.reserveUSD),
          });
        } else {
          existingToken.pairs.push(pair);
          existingToken.volume24h += parseFloat(pair.volumeUSD || 0);
          existingToken.reserveUSD += parseFloat(pair.reserveUSD);
        }
      }
    });
    return Array.from(tokenMap.values()).sort(
      (a, b) => b.reserveUSD - a.reserveUSD
    );
  }, [pairsData]);

  const expandedTokenAddresses = Array.from(expandedTokens);
  const { data: historyData } = useQuery({
    queryKey: ["tokenHistory", expandedTokenAddresses],
    queryFn: () => fetchTokensHistory(expandedTokenAddresses, "hour", 168),
    enabled: expandedTokenAddresses.length > 0,
    staleTime: 300000,
  });

  const toggleTokenExpanded = (tokenId) => {
    const newExpanded = new Set(expandedTokens);
    if (newExpanded.has(tokenId)) {
      newExpanded.delete(tokenId);
    } else {
      newExpanded.add(tokenId);
    }
    setExpandedTokens(newExpanded);
  };

  const openTradeModal = (token) => {
    setSelectedToken(token);
    setShowTradeModal(true);
  };

  const openLiquidityModal = (token) => {
    setSelectedToken(token);
    setShowLiquidityModal(true);
  };

  const closeModals = () => {
    setShowTradeModal(false);
    setShowLiquidityModal(false);
    setSelectedToken(null);
  };

  const formatPrice = (price) => {
    if (price === 0) return "$0.00";
    if (price < 0.01) return `$${price.toFixed(6)}`;
    if (price < 1) return `$${price.toFixed(4)}`;
    return `$${price.toFixed(2)}`;
  };

  const formatVolume = (volume) => {
    if (volume >= 1000000) return `$${(volume / 1000000).toFixed(2)}M`;
    if (volume >= 1000) return `$${(volume / 1000).toFixed(1)}K`;
    return `$${volume.toFixed(0)}`;
  };

  const formatReserve = (reserve) => {
    if (reserve >= 1000000) return `${(reserve / 1000000).toFixed(2)}M`;
    if (reserve >= 1000) return `${(reserve / 1000).toFixed(1)}K`;
    return reserve.toFixed(2);
  };

  const getChartData = (tokenId) => {
    if (!historyData?.data?.data?.[tokenId]) return [];
    return historyData.data.data[tokenId]
      .map((point) => ({
        timestamp: point.timestamp,
        price: parseFloat(point.priceUSD || 0),
      }))
      .slice(-24);
  };

  if (pairsLoading) {
    return (
      <div className={`dex-section ${theme}`}>
        <div className="loading-content">
          <div className="loading-spinner"></div>
          <p>Loading DEX data...</p>
        </div>
      </div>
    );
  }

  if (pairsError) {
    return (
      <div className={`dex-section ${theme}`}>
        <div className="error-content">
          <p>Error loading DEX data: {pairsError.message}</p>
        </div>
      </div>
    );
  }

  return (
    <div className={`dex-section ${theme}`}>
      <div className="dex-header">
        <h1>Decentralized Exchange</h1>
        <p>Trade tokens and provide liquidity to earn fees</p>
      </div>
      <DexStats
        tokensData={tokensData}
        formatVolume={formatVolume}
        theme={theme}
      />
      <TokensList
        tokensData={tokensData}
        expandedTokens={expandedTokens}
        toggleTokenExpanded={toggleTokenExpanded}
        formatPrice={formatPrice}
        formatVolume={formatVolume}
        formatReserve={formatReserve}
        getChartData={getChartData}
        openTradeModal={openTradeModal}
        openLiquidityModal={openLiquidityModal}
      />
      {/* Trade Modal */}
      <TradeModal
        isOpen={showTradeModal}
        onClose={closeModals}
        selectedToken={selectedToken}
        pairsData={pairsData?.data}
      />
      {/* Liquidity Modal */}
      <LiquidityModal
        isOpen={showLiquidityModal}
        onClose={closeModals}
        selectedToken={selectedToken}
        pairsData={pairsData?.data}
        projectsData={enhancedProjectsData}
        accountData={accountData}
      />
    </div>
  );
};

export default DexSection;
