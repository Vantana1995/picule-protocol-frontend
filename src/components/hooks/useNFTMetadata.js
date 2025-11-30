import { useMemo } from "react";
import { useQueryClient, useQuery } from "@tanstack/react-query";
import {
  fetchMultipleSpecificNFTMetadata,
  fetchSingleNFTMetadata,
} from "../blockchain/fetchNFTMetadata.js";
/**
 * hook to get metadata from NFT storage within contract address
 * @param {string} contractAddress - address NFT contract
 * @returns {Object} object with metadata
 */
export const useNFTMetadata = (contractAddress) => {
  const queryClient = useQueryClient();

  const nftMetadataStorage = queryClient.getQueryData(["activeICOsMetadata"]);

  const nftMetadata = useMemo(() => {
    if (!contractAddress) {
      console.log("No contract address provided");
      return {
        isLoading: false,
        error: "No contract address provided",
        contractAddress: null,
        contractName: null,
        tokenId: null,
        name: null,
        description: null,
        image: null,
        attributes: [],
        tokenURI: null,
      };
    }

    const hasData = Object.keys(nftMetadataStorage).length > 0;

    if (!hasData) {
      console.log("No data in storage yet, still loading...");
      return {
        isLoading: true,
        error: null,
        contractAddress: contractAddress,
        contractName: null,
        tokenId: null,
        name: null,
        description: null,
        image: null,
        attributes: [],
        tokenURI: null,
      };
    }

    let foundMetadata = null;
    let foundProjectNum = null;

    for (const [projectNum, projectData] of Object.entries(
      nftMetadataStorage
    )) {
      if (
        projectData?.erc721Address?.toLowerCase() ===
        contractAddress.toLowerCase()
      ) {
        foundMetadata = projectData.nftMetadata;
        foundProjectNum = projectNum;
        break;
      }
    }

    if (!foundMetadata) {
      console.log("NFT metadata not found for contract:", contractAddress);
      console.log(
        "Available contracts:",
        Object.values(nftMetadataStorage)
          .map((data) => data?.erc721Address)
          .filter(Boolean)
      );
      return {
        isLoading: false,
        error: "NFT metadata not found",
        contractAddress: contractAddress,
        contractName: null,
        tokenId: null,
        name: null,
        description: null,
        image: null,
        attributes: [],
        tokenURI: null,
      };
    }

    const result = {
      isLoading: false,
      error: foundMetadata.error || null,
      contractAddress: foundMetadata.contractAddress || contractAddress,
      contractName: foundMetadata.contractName,
      tokenId: foundMetadata.tokenId,
      name: foundMetadata.name,
      description: foundMetadata.description,
      image: foundMetadata.image,
      attributes: foundMetadata.attributes || [],
      tokenURI: foundMetadata.tokenURI,
      projectNum: foundProjectNum,
    };

    return result;
  }, [contractAddress, nftMetadataStorage]);

  return nftMetadata;
};

/**
 * hook to get data about nft from erc721 address + id
 * @param {Array} nftList - massive of objects {contractAddress, tokenId}
 * @returns {Object} object with metadata NFT
 */
export const useSpecificNFTMetadata = (nftList) => {
  const queryKey = useMemo(() => {
    if (!nftList || !Array.isArray(nftList) || nftList.length === 0) {
      return ["specificNFTMetadata", "empty"];
    }

    const sortedList = nftList
      .map((nft) => `${nft.contractAddress?.toLowerCase()}-${nft.tokenId}`)
      .sort()
      .join(",");

    return ["specificNFTMetadata", sortedList];
  }, [nftList]);

  const {
    data: nftMetadata,
    isLoading,
    error,
    refetch,
  } = useQuery({
    queryKey,
    queryFn: () => {
      if (!nftList || nftList.length === 0) {
        return [];
      }
      return fetchMultipleSpecificNFTMetadata(nftList);
    },
    enabled: !!nftList && nftList.length > 0,
    staleTime: 300000,
    refetchInterval: 600000,
    retry: 2,
  });

  // key to search for contractAddress-tokenId
  const metadataMap = useMemo(() => {
    if (!nftMetadata || !Array.isArray(nftMetadata)) {
      return {};
    }

    const map = {};
    nftMetadata.forEach((metadata) => {
      const key = `${metadata.contractAddress?.toLowerCase()}-${
        metadata.tokenId
      }`;
      map[key] = metadata;
    });

    return map;
  }, [nftMetadata]);

  // metadata of a single NFT
  const getNFTMetadata = useMemo(() => {
    return (contractAddress, tokenId) => {
      const key = `${contractAddress?.toLowerCase()}-${tokenId}`;
      return metadataMap[key] || null;
    };
  }, [metadataMap]);

  return {
    nftMetadata: nftMetadata || [],
    metadataMap,
    getNFTMetadata,
    isLoading,
    error,
    refetch,
    hasData: !!nftMetadata && nftMetadata.length > 0,
  };
};

/**
 * hood to get single NFT metadata
 * @param {string} contractAddress - erc721 address NFT
 * @param {string|number} tokenId - tokenID
 * @returns {Object} object with metadata NFT
 */
export const useSingleNFTMetadata = (contractAddress, tokenId) => {
  const {
    data: nftMetadata,
    isLoading,
    error,
    refetch,
  } = useQuery({
    queryKey: [
      "singleNFTMetadata",
      contractAddress?.toLowerCase(),
      tokenId?.toString(),
    ],
    queryFn: () => fetchSingleNFTMetadata(contractAddress, tokenId),
    enabled: !!contractAddress && !!tokenId,
    staleTime: 300000,
    refetchInterval: 600000,
    retry: 2,
  });

  return {
    nftMetadata,
    isLoading,
    error,
    refetch,
    hasData: !!nftMetadata,
  };
};

export default { useSpecificNFTMetadata, useNFTMetadata, useSingleNFTMetadata };
