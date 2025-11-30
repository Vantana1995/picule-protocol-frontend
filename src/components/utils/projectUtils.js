export const getProjectName = (
  projectId,
  status,
  icoData,
  metadataCollection
) => {
  let projectName = icoData?.name || `Project #${projectId}`;

  let metadata = [];
  if (status === "active") {
    metadata = metadataCollection.active || [];
  } else if (status === "completed") {
    metadata = metadataCollection.finished || [];
  } else if (status === "failed") {
    metadata = metadataCollection.failed || [];
  }

  if (icoData?.erc721 && metadata.length > 0) {
    const nftMetadata = metadata.find(
      (meta) =>
        meta.contractAddress?.toLowerCase() === icoData.erc721?.toLowerCase()
    );

    if (nftMetadata?.contractName) {
      projectName = nftMetadata.contractName;
    }
  }

  return projectName;
};

export const getProjectStatus = (
  projectId,
  activeICOs,
  completedICOs,
  failedICOs
) => {
  if (activeICOs.find((ico) => ico.numOfRequest === projectId)) {
    return {
      status: "active",
      icoData: activeICOs.find((ico) => ico.numOfRequest === projectId),
    };
  }

  if (completedICOs.find((ico) => ico.numOfRequest === projectId)) {
    return {
      status: "completed",
      icoData: completedICOs.find((ico) => ico.numOfRequest === projectId),
    };
  }

  if (failedICOs.find((ico) => ico.numOfRequest === projectId)) {
    return {
      status: "failed",
      icoData: failedICOs.find((ico) => ico.numOfRequest === projectId),
    };
  }

  return { status: "unknown", icoData: null };
};
export const STATUS_COLORS = {
  active: "#22c55e",
  completed: "#3b82f6",
  failed: "#ef4444",
  unknown: "#6b7280",
};
