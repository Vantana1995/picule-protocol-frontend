import { useState, useMemo, useCallback, useEffect } from "react";
import { useAccount } from "wagmi";
import {
  useAccountData,
  useProjects,
  useBatchFundsManagerData,
  useCheckpoints,
  useUserBonusClaims,
  formatProjectData,
} from "../blockchain/ico/fetchGraphICO.js";
import {
  getCurrentCheckpointNumber,
  getBatchCheckpointAmounts,
} from "../blockchain/contractCheckpoint.js";
import {
  mapNFTsToFundsManagers,
  getCheckpointRange,
} from "../utils/staking.js";

export const useNFTStaking = () => {
  const { address: userAddress } = useAccount();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [contractData, setContractData] = useState({});
  const [currentCheckpoints, setCurrentCheckpoints] = useState({});

  const { data: accountData, isLoading: accountLoading } =
    useAccountData(userAddress);
  const { data: projectsData, isLoading: projectsLoading } = useProjects();
  const { data: checkpointsData, isLoading: checkpointsLoading } =
    useCheckpoints();
  const { data: userBonusClaimsData, isLoading: bonusClaimsLoading } =
    useUserBonusClaims(userAddress);

  const nftData = useMemo(() => {
    if (!accountData?.data?.ERC721tokens) return [];

    return accountData.data.ERC721tokens.map((nft) => ({
      id: nft.id,
      tokenId: nft.identifier,
      address: nft.id.toLowerCase(),
    }));
  }, [accountData]);

  const { nftToFundsManagerMap, fundsManagerAddresses } = useMemo(() => {
    const formatted = formatProjectData(projectsData);
    const mapping = mapNFTsToFundsManagers(nftData, formatted);
    const addresses = [
      ...new Set(
        Object.values(mapping).map((item) => item.fundsManagerAddress)
      ),
    ];

    return {
      nftToFundsManagerMap: mapping,
      fundsManagerAddresses: addresses,
    };
  }, [projectsData, nftData]);

  const { data: fundsManagerData, isLoading: fundsManagerLoading } =
    useBatchFundsManagerData(fundsManagerAddresses);

  const fetchCurrentCheckpoints = useCallback(async () => {
    if (fundsManagerAddresses.length === 0) return;

    try {
      const checkpointPromises = fundsManagerAddresses.map(async (address) => {
        try {
          const currentCheckpoint = await getCurrentCheckpointNumber(address);
          return { address, currentCheckpoint };
        } catch (error) {
          console.error(`Error getting checkpoint for ${address}:`, error);
          return { address, currentCheckpoint: 0, error: error.message };
        }
      });

      const results = await Promise.all(checkpointPromises);
      const checkpointMap = {};
      results.forEach(({ address, currentCheckpoint, error }) => {
        checkpointMap[address] = { currentCheckpoint, error };
      });

      setCurrentCheckpoints(checkpointMap);
    } catch (error) {
      console.error("Error fetching current checkpoints:", error);
      setError(error.message);
    }
  }, [fundsManagerAddresses]);

  const fetchContractData = useCallback(async () => {
    if (
      !fundsManagerData?.data ||
      fundsManagerAddresses.length === 0 ||
      !userBonusClaimsData?.data
    ) {
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const contractResults = {};

      for (const address of fundsManagerAddresses) {
        const managerData = fundsManagerData.data[address];
        const currentCheckpointInfo = currentCheckpoints[address];

        if (!managerData || !currentCheckpointInfo?.currentCheckpoint) continue;

        const nftForThisManager = nftData.filter((nft) => {
          const mapping = nftToFundsManagerMap[nft.address];
          return mapping?.fundsManagerAddress === address;
        });

        if (nftForThisManager.length === 0) continue;

        for (const nft of nftForThisManager) {
          const nftBonusClaims = userBonusClaimsData.data.filter(
            (claim) =>
              claim.tokenId === nft.tokenId &&
              claim.user.toLowerCase() === userAddress.toLowerCase()
          );

          const lpLockEvents =
            managerData.lpLocked?.filter(
              (event) => event.tokenId === nft.tokenId
            ) || [];

          const checkpointRange = getCheckpointRange(
            lpLockEvents,
            nftBonusClaims,
            currentCheckpointInfo.currentCheckpoint,
            userAddress
          );

          if (checkpointRange.checkpointsToCalculate.length > 0) {
            const checkpointData = await getBatchCheckpointAmounts(
              address,
              checkpointRange.checkpointsToCalculate
            );

            if (!contractResults[address]) {
              contractResults[address] = {};
            }
            contractResults[address][nft.tokenId] = {
              checkpointData,
              checkpointRange,
            };
          }
        }
      }

      setContractData(contractResults);
    } catch (error) {
      console.error("Error fetching contract data:", error);
      setError(error.message);
    } finally {
      setLoading(false);
    }
  }, [
    fundsManagerData,
    fundsManagerAddresses,
    currentCheckpoints,
    nftData,
    nftToFundsManagerMap,
    userBonusClaimsData,
    userAddress,
  ]);

  useEffect(() => {
    fetchCurrentCheckpoints();
  }, [fetchCurrentCheckpoints]);

  useEffect(() => {
    if (Object.keys(currentCheckpoints).length > 0) {
      fetchContractData();
    }
  }, [fetchContractData, currentCheckpoints]);

  const nftStakingData = useMemo(() => {
    if (
      !nftData.length ||
      !fundsManagerData?.data ||
      !userBonusClaimsData?.data
    ) {
      return [];
    }

    return nftData.map((nft) => {
      const mapping = nftToFundsManagerMap[nft.address];
      if (!mapping) {
        return {
          ...nft,
          hasStaking: false,
          project: null,
          fundsManager: null,
          stakingInfo: null,
        };
      }

      const fundsManagerInfo =
        fundsManagerData.data[mapping.fundsManagerAddress];
      const contractCheckpoints = contractData[mapping.fundsManagerAddress];

      const nftBonusClaims = userBonusClaimsData.data.filter(
        (claim) =>
          claim.tokenId === nft.tokenId &&
          claim.user.toLowerCase() === userAddress.toLowerCase()
      );

      const totalCheckpoints = checkpointsData?.data?.length || 0;
      const userCheckpointsCount = fundsManagerInfo?.checkpoints?.length || 0;
      const claimedCheckpoints = new Set(
        nftBonusClaims.map((claim) => claim.checkpointTo)
      ).size;
      const pendingCheckpoints = userCheckpointsCount - claimedCheckpoints;

      let pendingRewards = { token0: { amount: "0" }, token1: { amount: "0" } };

      if (contractCheckpoints && pendingCheckpoints > 0) {
        const lastClaimedCheckpoint = Math.max(
          ...nftBonusClaims.map((claim) => claim.checkpointTo),
          0
        );
        const availableCheckpoints = Object.keys(
          contractCheckpoints.checkpoints
        )
          .map(Number)
          .filter((cp) => cp > lastClaimedCheckpoint);

        availableCheckpoints.forEach((checkpointNum) => {
          const checkpointData = contractCheckpoints.checkpoints[checkpointNum];
          if (checkpointData && !checkpointData.error) {
            pendingRewards.token0.amount = (
              BigInt(pendingRewards.token0.amount) +
              BigInt(checkpointData.token0Amount)
            ).toString();
            pendingRewards.token1.amount = (
              BigInt(pendingRewards.token1.amount) +
              BigInt(checkpointData.token1Amount)
            ).toString();
          }
        });
      }

      const claimedRewards = nftBonusClaims.reduce(
        (acc, claim) => {
          const isToken0 =
            claim.tokenClaimed.toLowerCase() <
            mapping.project.nft.id.toLowerCase();
          if (isToken0) {
            acc.token0.amount = (
              BigInt(acc.token0.amount) + BigInt(claim.amount)
            ).toString();
          } else {
            acc.token1.amount = (
              BigInt(acc.token1.amount) + BigInt(claim.amount)
            ).toString();
          }
          return acc;
        },
        { token0: { amount: "0" }, token1: { amount: "0" } }
      );

      return {
        ...nft,
        hasStaking: true,
        project: mapping.project,
        fundsManager: mapping.fundsManagerAddress,
        stakingInfo: {
          totalCheckpoints,
          userCheckpointsCount,
          claimedCheckpoints,
          pendingCheckpoints,
          pendingRewards,
          claimedRewards,
          bonusClaims: nftBonusClaims,
          lpLocked: fundsManagerInfo?.lpLocked || [],
          lastClaimedAt:
            nftBonusClaims.length > 0
              ? Math.max(...nftBonusClaims.map((claim) => claim.timestamp))
              : null,
        },
      };
    });
  }, [
    nftData,
    nftToFundsManagerMap,
    fundsManagerData,
    contractData,
    userBonusClaimsData,
    checkpointsData,
    userAddress,
  ]);

  const nftStakingStats = useMemo(() => {
    const stakingNFTs = nftStakingData.filter((nft) => nft.hasStaking);

    const totalPendingToken0 = stakingNFTs.reduce(
      (sum, nft) =>
        sum + BigInt(nft.stakingInfo?.pendingRewards?.token0?.amount || "0"),
      0n
    );

    const totalPendingToken1 = stakingNFTs.reduce(
      (sum, nft) =>
        sum + BigInt(nft.stakingInfo?.pendingRewards?.token1?.amount || "0"),
      0n
    );

    const totalClaimedToken0 = stakingNFTs.reduce(
      (sum, nft) =>
        sum + BigInt(nft.stakingInfo?.claimedRewards?.token0?.amount || "0"),
      0n
    );

    const totalClaimedToken1 = stakingNFTs.reduce(
      (sum, nft) =>
        sum + BigInt(nft.stakingInfo?.claimedRewards?.token1?.amount || "0"),
      0n
    );

    return {
      totalNFTs: nftData.length,
      stakingNFTs: stakingNFTs.length,
      totalPendingCheckpoints: stakingNFTs.reduce(
        (sum, nft) => sum + (nft.stakingInfo?.pendingCheckpoints || 0),
        0
      ),
      totalClaimedCheckpoints: stakingNFTs.reduce(
        (sum, nft) => sum + (nft.stakingInfo?.claimedCheckpoints || 0),
        0
      ),
      totalPendingRewards: {
        token0: totalPendingToken0.toString(),
        token1: totalPendingToken1.toString(),
      },
      totalClaimedRewards: {
        token0: totalClaimedToken0.toString(),
        token1: totalClaimedToken1.toString(),
      },
    };
  }, [nftStakingData, nftData.length]);

  const refreshData = useCallback(async () => {
    await fetchCurrentCheckpoints();
    await fetchContractData();
  }, [fetchCurrentCheckpoints, fetchContractData]);

  return {
    userAddress,
    nftData: nftStakingData,
    nftStakingStats,
    loading:
      loading ||
      accountLoading ||
      projectsLoading ||
      checkpointsLoading ||
      bonusClaimsLoading ||
      fundsManagerLoading,
    error,
    refreshData,
    hasNFTs: nftData.length > 0,
    hasStakingNFTs: nftStakingData.filter((nft) => nft.hasStaking).length > 0,
    isReady: !loading && !!userAddress,
  };
};
