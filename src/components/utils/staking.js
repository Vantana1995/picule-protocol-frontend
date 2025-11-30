export const mapNFTsToFundsManagers = (nftTokens, projects) => {
  if (!nftTokens || !projects) return {};

  const nftToFundsManagerMap = {};

  nftTokens.forEach((nft) => {
    const project = projects.find(
      (project) => project.nft?.id?.toLowerCase() === nft.id?.toLowerCase()
    );

    if (project && project.fundsManager?.id) {
      nftToFundsManagerMap[nft.id.toLowerCase()] = {
        fundsManagerAddress: project.fundsManager.id,
        project: project,
        nftData: nft,
      };
    }
  });

  return nftToFundsManagerMap;
};
export const getCheckpointRange = (
  lpLockEvents,
  bonusClaimedEvents,
  currentCheckpoint,
  userAddress
) => {
  const userLpLockEvents = lpLockEvents.filter(
    (event) => event.lpProvider?.toLowerCase() === userAddress.toLowerCase()
  );

  const lockCheckpoint =
    userLpLockEvents.length > 0
      ? Math.min(
          ...userLpLockEvents.map((event) => event.checkpointNumber || 0)
        )
      : 0;

  const lastClaimedCheckpoint =
    bonusClaimedEvents.length > 0
      ? Math.max(...bonusClaimedEvents.map((event) => event.checkpointTo || 0))
      : 0;

  const startCheckpoint = Math.max(lastClaimedCheckpoint + 1, lockCheckpoint);

  const endCheckpoint = currentCheckpoint;

  const checkpointsToCalculate = [];
  for (let i = startCheckpoint; i <= endCheckpoint; i++) {
    checkpointsToCalculate.push(i);
  }

  return {
    startCheckpoint,
    endCheckpoint,
    checkpointsToCalculate,
    lockCheckpoint,
    lastClaimedCheckpoint,
  };
};
export const getTokenOrder = (tokenA, tokenB) => {
  const addressA = tokenA.toLowerCase();
  const addressB = tokenB.toLowerCase();

  return addressA < addressB
    ? { token0: tokenA, token1: tokenB }
    : { token0: tokenB, token1: tokenA };
};
