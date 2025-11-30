import { useQuery } from "@tanstack/react-query";

const API_URL = "https://api.picule.xyz/api";

export const apiRequest = async (endpoint) => {
  const response = await fetch(`${API_URL}${endpoint}`, {
    method: "GET",
    headers: {
      "Content-Type": "application/json",
    },
  });

  if (!response.ok) {
    throw new Error(`API Error: ${response.status} ${response.statusText}`);
  }

  const data = await response.json();
  return data;
};

export const fetchICORequests = async (queryClient) => {
  try {
    const data = await apiRequest(`/ico-requests`);
    queryClient.setQueryData(["icoRequests"], data);
    return data;
  } catch (error) {
    console.error("Error fetching ICO requests:", error);
    throw error;
  }
};

export const useContributions = (icoId = null) => {
  const queryParams = new URLSearchParams();

  if (icoId) {
    queryParams.append("icoId", icoId);
  }

  const queryString = queryParams.toString();
  const url = queryString ? `/contributions?${queryString}` : "/contributions";

  return useQuery({
    queryKey: ["contributions", icoId],
    queryFn: () => apiRequest(url),
    staleTime: 50000, // 50s - data can be slightly stale
    refetchInterval: 60000, // Reduced from 10s to 60s (6x less API calls)
    enabled: !!icoId || icoId === null,
  });
};

export const useStats = () => {
  return useQuery({
    queryKey: ["stats"],
    queryFn: () => apiRequest("/stats/global"),
    staleTime: Infinity,
    refetchInterval: 60000,
  });
};

export const checkForUpdates = async (queryClient) => {
  try {
    // Get current cached data (READ ONLY)
    const currentDataWrapper = queryClient.getQueryData(["icoRequests"]);
    const currentData = currentDataWrapper?.data || [];

    console.log(`Current cached ICOs: ${currentData.length}`);

    // Fetch fresh data from API
    const newDataWrapper = await apiRequest(`/ico-requests`);
    const newData = newDataWrapper?.data || [];

    console.log(`Fresh API ICOs: ${newData.length}`);

    // Find truly new ICOs by comparing IDs
    const newICOs = newData.filter(
      (newIco) => !currentData.some((currentIco) => currentIco.id === newIco.id)
    );

    // NO CACHE MODIFICATION - just return comparison results
    if (newICOs.length === 0) {
      console.log("No new ICOs found");
      return {
        hasUpdates: false,
        newICOs: [],
        newNumbers: [],
        freshData: newDataWrapper, // Return fresh data for manual cache update if needed
      };
    }

    console.log(
      `Found ${newICOs.length} new ICOs:`,
      newICOs.map((ico) => ico.numOfRequest)
    );

    return {
      hasUpdates: true,
      newICOs: newICOs,
      newNumbers: newICOs.map((ico) => ico.numOfRequest),
      freshData: newDataWrapper, // Return fresh data for manual cache update
    };
  } catch (error) {
    console.error("Error checking for updates:", error);

    return {
      hasUpdates: false,
      newICOs: [],
      newNumbers: [],
      error: error.message,
      freshData: null,
    };
  }
};

export const formatICOData = (icoData) => {
  if (!icoData?.data) return [];

  return icoData.data.map((ico) => ({
    ...ico,

    formattedCreatedAt: new Date(ico.createdAt * 1000).toLocaleString(),
    contributionsCount: ico.totalContributors || 0,
    totalAmount: ico.totalContributions || 0,
  }));
};
export const useAccountData = (address) => {
  return useQuery({
    queryKey: ["account", address],
    queryFn: () => apiRequest(`/accounts/${address}`),
    enabled: !!address,
    staleTime: 50000,
    refetchInterval: 60000,
  });
};
export const useAccountStats = (address) => {
  return useQuery({
    queryKey: ["accountStats", address],
    queryFn: () => apiRequest(`/accounts/${address}/stats`),
    enabled: !!address,
    staleTime: 60000,
    refetchInterval: 60000,
  });
};
export const useAccounts = (limit = 100, offset = 0) => {
  return useQuery({
    queryKey: ["accounts", limit, offset],
    queryFn: () => apiRequest(`/accounts?limit=${limit}&offset=${offset}`),
    staleTime: 120000,
    refetchInterval: 120000,
  });
};
export const fetchAccountData = async (address, queryClient) => {
  try {
    const data = await apiRequest(`/accounts/${address}`);
    queryClient.setQueryData(["account", address], data);
    return data;
  } catch (error) {
    console.error("Error fetching account data:", error);
    throw error;
  }
};
export const formatAccountData = (accountData) => {
  if (!accountData?.data) return null;

  const account = accountData.data;

  return {
    ...account,
    usdSwappedFormatted: Number(account.usdSwapped || 0).toFixed(2),
    totalContributions: account.contributions?.length || 0,
    totalNFTs: account.ERC721tokens?.length || 0,
    totalProjects: account.createdProjects?.length || 0,
    totalListings: account.listings?.length || 0,
    activeListing:
      account.listings?.filter((listing) => listing.active)?.length || 0,
    totalSales:
      (account.salesAsBuyer?.length || 0) +
      (account.salesAsSeller?.length || 0),
    liquidityPositionsCount: account.liquidityPositions?.length || 0,
  };
};
export const useTokens = () => {
  return useQuery({
    queryKey: ["tokens"],
    queryFn: () => apiRequest("/tokens"),
    staleTime: 25000, // 25s - Portfolio PnL calculations need fresh prices
    refetchInterval: 30000, // 30s - ensures ≤30s data freshness for PnL
  });
};
export const useTokenHistory = (
  tokenAddress,
  timeframe = "hour",
  limit = 168
) => {
  return useQuery({
    queryKey: ["tokenHistory", tokenAddress, timeframe, limit],
    queryFn: () =>
      apiRequest(
        `/tokens/${tokenAddress}/history?timeframe=${timeframe}&limit=${limit}`
      ),
    enabled: !!tokenAddress,
    staleTime: 60000,
    refetchInterval: 60000,
  });
};
export const useTokenPrice = (tokenAddress) => {
  return useQuery({
    queryKey: ["tokenPrice", tokenAddress],
    queryFn: () => apiRequest(`/tokens/${tokenAddress}/price`),
    enabled: !!tokenAddress,
    staleTime: 25000, // 25s - prices can be slightly stale
    refetchInterval: 30000, // Reduced from 10s to 30s (3x less API calls)
  });
};
export const fetchTokenPrices = async (tokenAddresses) => {
  try {
    if (!tokenAddresses || tokenAddresses.length === 0) {
      return { success: true, data: { prices: {}, count: 0 } };
    }

    const addressesParam = tokenAddresses.join(",");
    const data = await apiRequest(`/tokens/prices?addresses=${addressesParam}`);
    return data;
  } catch (error) {
    console.error("Error fetching token prices:", error);
    throw error;
  }
};
export const fetchTokensHistory = async (
  tokenAddresses,
  timeframe = "hour",
  limit = 168
) => {
  try {
    if (!tokenAddresses || tokenAddresses.length === 0) {
      return { success: true, data: { data: {}, timeframe, limit, count: 0 } };
    }

    const addressesParam = tokenAddresses.join(",");
    const data = await apiRequest(
      `/tokens/history?addresses=${addressesParam}&timeframe=${timeframe}&limit=${limit}`
    );
    return data;
  } catch (error) {
    console.error("Error fetching tokens history:", error);
    throw error;
  }
};
// ============ PORTFOLIO HOOKS ============
export const usePortfolioData = (tokenAddresses) => {
  const { data: allTokens, isLoading: isLoadingTokens } = useTokens();

  const pricesQuery = useQuery({
    queryKey: ["portfolioPrices", tokenAddresses],
    queryFn: () => fetchTokenPrices(tokenAddresses),
    enabled: !!tokenAddresses && tokenAddresses.length > 0,
    staleTime: 30000,
    refetchInterval: 30000,
  });

  const historyQuery = useQuery({
    queryKey: ["portfolioHistory", tokenAddresses],
    queryFn: () => fetchTokensHistory(tokenAddresses, "hour", 168),
    enabled: !!tokenAddresses && tokenAddresses.length > 0,
    staleTime: 60000,
    refetchInterval: 60000,
  });

  return {
    allTokens: allTokens?.data || [],
    prices: pricesQuery.data?.data?.prices || {},
    history: historyQuery.data?.data?.data || {},
    isLoadingTokens,
    isLoadingPrices: pricesQuery.isLoading,
    isLoadingHistory: historyQuery.isLoading,
    isLoading:
      isLoadingTokens || pricesQuery.isLoading || historyQuery.isLoading,
    error: pricesQuery.error || historyQuery.error,
  };
};
export const useTokensHistoryMultiTimeframe = (tokenAddresses) => {
  const minuteQuery = useQuery({
    queryKey: ["tokensHistory", tokenAddresses, "minute"],
    queryFn: () => fetchTokensHistory(tokenAddresses, "minute", 1440),
    enabled: !!tokenAddresses && tokenAddresses.length > 0,
    staleTime: 60000,
  });
  const hourQuery = useQuery({
    queryKey: ["tokensHistory", tokenAddresses, "hour"],
    queryFn: () => fetchTokensHistory(tokenAddresses, "hour", 168),
    enabled: !!tokenAddresses && tokenAddresses.length > 0,
    staleTime: 300000,
  });
  const dayQuery = useQuery({
    queryKey: ["tokensHistory", tokenAddresses, "day"],
    queryFn: () => fetchTokensHistory(tokenAddresses, "day", 30),
    enabled: !!tokenAddresses && tokenAddresses.length > 0,
    staleTime: 600000,
  });
  return {
    minuteData: minuteQuery.data?.data?.data || {},
    hourData: hourQuery.data?.data?.data || {},
    dayData: dayQuery.data?.data?.data || {},
    isLoading:
      minuteQuery.isLoading || hourQuery.isLoading || dayQuery.isLoading,
    error: minuteQuery.error || hourQuery.error || dayQuery.error,
  };
};
// ============ FUNDS MANAGER HOOKS ============
export const useFundsManagerData = (address) => {
  return useQuery({
    queryKey: ["fundsManager", address],
    queryFn: () => apiRequest(`/funds-manager/${address}`),
    enabled: !!address,
    staleTime: 60000,
    refetchInterval: 60000,
  });
};
export const useUserBonusClaims = (userAddress) => {
  return useQuery({
    queryKey: ["bonusClaims", userAddress],
    queryFn: () => apiRequest(`/bonus-claims/${userAddress}`),
    enabled: !!userAddress,
    staleTime: 60000,
    refetchInterval: 60000,
  });
};
export const useCheckpoints = () => {
  return useQuery({
    queryKey: ["checkpoints"],
    queryFn: () => apiRequest("/checkpoints"),
    staleTime: 120000,
    refetchInterval: 120000,
  });
};
// ============ PAIRS HOOKS ============
export const usePairs = () => {
  return useQuery({
    queryKey: ["pairs"],
    queryFn: () => apiRequest("/pairs"),
    staleTime: 25000, // 25s - DEX prices need to be fresh
    refetchInterval: 30000, // 30s - ensures ≤30s data freshness for DEX
  });
};

// ============ PROJECTS HOOKS ============
export const useProjects = (recent = false, limit = 20) => {
  const queryParams = new URLSearchParams();

  if (recent) {
    queryParams.append("recent", "true");
    queryParams.append("limit", limit.toString());
  }

  const queryString = queryParams.toString();
  const url = queryString ? `/projects?${queryString}` : "/projects";

  return useQuery({
    queryKey: ["projects", recent, limit],
    queryFn: () => apiRequest(url),
    staleTime: 300000,
    refetchInterval: 300000,
  });
};

// ============ BATCH FUNDS MANAGER HOOKS ============
export const useBatchFundsManagerData = (addresses) => {
  return useQuery({
    queryKey: ["batchFundsManager", addresses],
    queryFn: () => {
      if (!addresses || addresses.length === 0) {
        return { success: true, data: {} };
      }
      const addressesParam = addresses.join(",");
      return apiRequest(`/funds-manager/batch?addresses=${addressesParam}`);
    },
    enabled: !!addresses && addresses.length > 0,
    staleTime: 600000,
    refetchInterval: 600000,
  });
};

export const useFundsManagerDataSingle = (address) => {
  return useQuery({
    queryKey: ["fundsManagerSingle", address],
    queryFn: () => apiRequest(`/funds-manager/${address}`),
    enabled: !!address,
    staleTime: 600000,
    refetchInterval: 600000,
  });
};

// ============ UTILITY FUNCTIONS ============
export const formatProjectData = (projectsData) => {
  if (!projectsData?.data) return [];

  return projectsData.data.map((project) => ({
    ...project,
    fundsManagerAddress: project.fundsManager?.id,
    nftAddress: project.nft?.id,
    nftName: project.nft?.name,
    nftSymbol: project.nft?.symbol,
    nftTotalSupply: project.nft?.totalSupply,
    formattedCreatedAt: new Date(project.createdAt * 1000).toLocaleString(),
  }));
};
// ============ MARKETPLACE HOOKS ============
export const useMarketplaceListings = () => {
  return useQuery({
    queryKey: ["marketplaceListings"],
    queryFn: () => apiRequest("/listings"),
    staleTime: 30000,
    refetchInterval: 60000,
  });
};

export const useMarketplaceSales = () => {
  return useQuery({
    queryKey: ["marketplaceSales"],
    queryFn: () => apiRequest("/sales"),
    staleTime: 30000,
    refetchInterval: 60000,
  });
};

export const useMarketplaceData = () => {
  const listingsQuery = useMarketplaceListings();
  const salesQuery = useMarketplaceSales();

  return {
    listings: listingsQuery.data?.data || [],
    sales: salesQuery.data?.data || [],
    isLoading: listingsQuery.isLoading || salesQuery.isLoading,
    error: listingsQuery.error || salesQuery.error,
    refetch: () => {
      listingsQuery.refetch();
      salesQuery.refetch();
    },
  };
};
